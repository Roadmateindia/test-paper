'use strict';
const { pool } = require('../config/database');
const crypto = require('crypto');

const generateInviteCode = () => crypto.randomBytes(4).toString('hex').toUpperCase();

const createGroup = async (userId, name, description = '') => {
  let inviteCode;
  for (let i = 0; i < 5; i++) {
    inviteCode = generateInviteCode();
    const [exists] = await pool.execute(
      `SELECT id FROM tp_study_groups WHERE invite_code = ?`,
      [inviteCode]
    );
    if (exists.length === 0) break;
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.execute(
      `INSERT INTO tp_study_groups (name, description, invite_code, created_by) VALUES (?, ?, ?, ?)`,
      [name, description, inviteCode, userId]
    );
    const groupId = result.insertId;
    await conn.execute(
      `INSERT INTO tp_group_members (group_id, user_id, role) VALUES (?, ?, 'admin')`,
      [groupId, userId]
    );
    await conn.commit();
    return { id: groupId, name, description, invite_code: inviteCode };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
};

const joinGroup = async (userId, inviteCode) => {
  const [groups] = await pool.execute(
    `SELECT id, name FROM tp_study_groups WHERE invite_code = ? AND is_active = 1`,
    [inviteCode.toUpperCase()]
  );
  if (groups.length === 0) throw new Error('Invalid or expired invite code');
  const group = groups[0];

  try {
    await pool.execute(
      `INSERT INTO tp_group_members (group_id, user_id, role) VALUES (?, ?, 'member')`,
      [group.id, userId]
    );
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') throw new Error('You are already a member of this group');
    throw e;
  }
  return group;
};

const getUserGroups = async (userId) => {
  const [rows] = await pool.execute(`
    SELECT g.id, g.name, g.description, g.invite_code, gm.role, g.created_at,
           (SELECT COUNT(*) FROM tp_group_members WHERE group_id = g.id) AS member_count,
           (SELECT COUNT(*) FROM tp_peer_paper_assignments ppa
            JOIN tp_peer_papers pp ON ppa.paper_id = pp.id
            WHERE ppa.assigned_to = ? AND pp.group_id = g.id AND ppa.status != 'completed') AS pending_papers
    FROM tp_study_groups g
    JOIN tp_group_members gm ON g.id = gm.group_id
    WHERE gm.user_id = ? AND g.is_active = 1
    ORDER BY g.created_at DESC
  `, [userId, userId]);
  return rows;
};

const getGroupDetails = async (groupId, userId) => {
  const [membership] = await pool.execute(
    `SELECT role FROM tp_group_members WHERE group_id = ? AND user_id = ?`,
    [groupId, userId]
  );
  if (membership.length === 0) throw new Error('Not a member of this group');

  const [groups] = await pool.execute(`SELECT * FROM tp_study_groups WHERE id = ?`, [groupId]);
  if (groups.length === 0) throw new Error('Group not found');
  const group = groups[0];

  const [members] = await pool.execute(`
    SELECT u.id, u.name, u.mobile, gm.role, gm.joined_at,
           COALESCE(ug.total_xp, 0) AS xp,
           COALESCE(ug.level, 1) AS level,
           COALESCE(ug.study_streak, 0) AS streak,
           COALESCE(ug.papers_created, 0) AS papers_created,
           COALESCE(ug.papers_solved, 0) AS papers_solved
    FROM tp_group_members gm
    JOIN tp_users u ON gm.user_id = u.id
    LEFT JOIN tp_user_gamification ug ON u.id = ug.user_id
    WHERE gm.group_id = ?
    ORDER BY COALESCE(ug.total_xp, 0) DESC
  `, [groupId]);

  const [recentLogs] = await pool.execute(`
    SELECT sl.id, sl.topic, sl.subject, sl.study_date, sl.time_spent_minutes,
           u.name AS user_name, u.id AS user_id
    FROM tp_study_logs sl
    JOIN tp_users u ON sl.user_id = u.id
    WHERE sl.group_id = ?
    ORDER BY sl.study_date DESC, sl.created_at DESC
    LIMIT 20
  `, [groupId]);

  const [pendingPapers] = await pool.execute(`
    SELECT ppa.id AS assignment_id, pp.id AS paper_id, pp.title,
           u.name AS creator_name, pp.time_limit_minutes, ppa.due_date,
           (SELECT COUNT(*) FROM tp_peer_paper_questions WHERE paper_id = pp.id) AS question_count
    FROM tp_peer_paper_assignments ppa
    JOIN tp_peer_papers pp ON ppa.paper_id = pp.id
    JOIN tp_users u ON pp.created_by = u.id
    WHERE ppa.assigned_to = ? AND pp.group_id = ? AND ppa.status != 'completed'
    ORDER BY ppa.assigned_at DESC
  `, [userId, groupId]);

  const [myPapers] = await pool.execute(`
    SELECT pp.id AS paper_id, pp.title, pp.topic, pp.time_limit_minutes, pp.created_at,
           (SELECT COUNT(*) FROM tp_peer_paper_questions WHERE paper_id = pp.id) AS question_count,
           (SELECT COUNT(*) FROM tp_peer_paper_assignments WHERE paper_id = pp.id AND status = 'completed') AS completed_count,
           (SELECT COUNT(*) FROM tp_peer_paper_assignments WHERE paper_id = pp.id) AS total_assigned
    FROM tp_peer_papers pp
    WHERE pp.group_id = ? AND pp.created_by = ?
    ORDER BY pp.created_at DESC
  `, [groupId, userId]);

  return { ...group, role: membership[0].role, members, recent_logs: recentLogs, pending_papers: pendingPapers, my_papers: myPapers };
};

const checkMembership = async (groupId, userId) => {
  const [rows] = await pool.execute(
    `SELECT role FROM tp_group_members WHERE group_id = ? AND user_id = ?`,
    [groupId, userId]
  );
  return rows[0] || null;
};

const getMembers = async (groupId) => {
  const [rows] = await pool.execute(`
    SELECT u.id, u.name, u.mobile, gm.role
    FROM tp_group_members gm
    JOIN tp_users u ON gm.user_id = u.id
    WHERE gm.group_id = ?
  `, [groupId]);
  return rows;
};

module.exports = { createGroup, joinGroup, getUserGroups, getGroupDetails, checkMembership, getMembers };
