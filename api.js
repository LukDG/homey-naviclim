'use strict';

const logger = require('./lib/logger');

module.exports = {
  // GET /status  ->  summary of every Naviclim AC device, used by the settings page
  async getStatus({ homey }) {
    const driver = homey.drivers.getDriver('naviclim-ac');
    return driver.getDevices().map((device) => device.getStatusSummary());
  },

  // GET /logs?tab=all|zigbee|errors&after=<id>  ->  lines newer than <id>, newest first
  async getLogs({ query }) {
    const tab = ['all', 'zigbee', 'errors'].includes(query && query.tab) ? query.tab : 'all';
    const after = Number(query && query.after) || 0;
    return logger.read({ tab, after, limit: 1000 });
  },

  // DELETE /logs  ->  empties the log
  async clearLogs() {
    logger.clear();
    return { ok: true };
  },
};
