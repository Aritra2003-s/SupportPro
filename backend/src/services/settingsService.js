/**
 * Settings Service
 * Manages system-wide key-value settings.
 */

const Setting = require('../models/Setting');

const DEFAULT_SETTINGS = [
  {
    key: 'company_name',
    value: 'SupportPro',
    group: 'general',
    description: 'Platform display name',
  },
  {
    key: 'support_email',
    value: 'support@supportpro.com',
    group: 'general',
    description: 'Primary support contact email',
  },
  {
    key: 'auto_assign_enabled',
    value: true,
    group: 'general',
    description: 'Enable automated workflow rules on new tickets',
  },
  {
    key: 'ai_auto_triage',
    value: false,
    group: 'ai',
    description: 'Automatically categorize incoming tickets with AI',
  },
];

const settingsService = {
  async getSettings() {
    let settings = await Setting.find().sort({ group: 1, key: 1 });
    if (settings.length === 0) {
      await Setting.insertMany(DEFAULT_SETTINGS);
      settings = await Setting.find().sort({ group: 1, key: 1 });
    }
    return settings;
  },

  async updateSettings(updates) {
    const ops = Object.entries(updates).map(([key, value]) => ({
      updateOne: {
        filter: { key },
        update: { $set: { value } },
        upsert: true,
      },
    }));

    if (ops.length > 0) {
      await Setting.bulkWrite(ops);
    }

    return this.getSettings();
  },
};

module.exports = settingsService;
