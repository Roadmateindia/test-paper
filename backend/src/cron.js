'use strict';
const { pool } = require('./config/database');
const { initDb } = require('./config/initDb');
const { findDueRevisions } = require('./services/revisionService');
const { generateRevisionPaper } = require('./services/autoRevisionService');
const logger = require('./config/logger');

const runDailyRevisionCheck = async () => {
  const dueRevisions = await findDueRevisions();
  logger.info(`Cron: found ${dueRevisions.length} due revisions`);

  let processed = 0;
  let papersGenerated = 0;

  for (const rev of dueRevisions) {
    try {
      const typeLabel = { '7day': '7-day', '30day': '30-day', '90day': '90-day' }[rev.revision_type] || rev.revision_type;

      // Auto-generate a revision paper from the question bank
      let paper = null;
      if (!rev.peer_paper_id) {
        paper = await generateRevisionPaper(rev).catch((e) => {
          logger.error(`AutoRevision failed for revision ${rev.id}: ${e.message}`);
          return null;
        });
        if (paper) papersGenerated++;
      }

      // Send notification
      const hasPaper = !!(paper || rev.peer_paper_id);
      const body = hasPaper
        ? `Your ${typeLabel} revision paper on "${rev.topic}" is ready — solve it now!`
        : `You studied "${rev.topic}" on ${String(rev.study_date).slice(0, 10)}. Time to revise!`;

      await pool.execute(
        `INSERT INTO tp_notifications (user_id, type, title, body, data) VALUES (?, ?, ?, ?, ?)`,
        [
          rev.user_id,
          'revision_due',
          `${typeLabel.replace('-', '-Day')} Revision Ready: ${rev.topic}`,
          body,
          JSON.stringify({ revision_id: rev.id, topic: rev.topic, has_paper: hasPaper }),
        ]
      );

      // Notify group members too if a paper was auto-generated
      if (paper && rev.group_id) {
        const [members] = await pool.execute(
          `SELECT user_id FROM tp_group_members WHERE group_id = ? AND user_id != ?`,
          [rev.group_id, rev.user_id]
        );
        for (const m of members) {
          await pool.execute(
            `INSERT INTO tp_notifications (user_id, type, title, body, data) VALUES (?, ?, ?, ?, ?)`,
            [
              m.user_id,
              'revision_paper_assigned',
              `New revision paper: ${rev.topic}`,
              `A ${typeLabel} revision paper on "${rev.topic}" has been assigned to you.`,
              JSON.stringify({ revision_id: rev.id, paper_id: paper.id, topic: rev.topic }),
            ]
          );
        }
      }

      await pool.execute(
        `UPDATE tp_revision_schedules SET status = 'notified' WHERE id = ?`,
        [rev.id]
      );
      processed++;
    } catch (e) {
      logger.error(`Error processing revision ${rev.id}: ${e.message}`);
    }
  }

  return { processed, papers_generated: papersGenerated, total: dueRevisions.length };
};

module.exports.handler = async (event, context) => {
  try {
    await initDb();
    const result = await runDailyRevisionCheck();
    logger.info('Cron completed:', result);
    return { statusCode: 200, body: JSON.stringify({ success: true, ...result }) };
  } catch (e) {
    logger.error('Cron failed:', e.message);
    throw e;
  }
};

module.exports.runDailyRevisionCheck = runDailyRevisionCheck;
