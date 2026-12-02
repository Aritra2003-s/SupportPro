/**
 * SLA Breach Checker Job
 * Runs every 15 minutes via node-cron to detect overdue tickets.
 */

const cron = require('node-cron');
const slaService = require('../services/slaService');

let task = null;

const startSlaChecker = () => {
  if (task) return task;

  task = cron.schedule('*/15 * * * *', async () => {
    try {
      const count = await slaService.checkSlaBreaches();
      if (count > 0) {
        console.log(`[SLA Checker] Flagged ${count} overdue ticket(s).`);
      }
    } catch (err) {
      console.error('[SLA Checker] Error:', err.message);
    }
  });

  return task;
};

module.exports = { startSlaChecker };
