'use strict';

const MODES = ['off', 'auto', 'cool', 'heat', 'dry', 'fan_only'];
const FAN_SPEEDS = ['auto', '1', '2', '3', '4'];

function getDevices(homey) {
  return homey.drivers.getDriver('naviclim-ac').getDevices();
}

function findDevice(homey, id) {
  const device = getDevices(homey).find((d) => (d.getData() || {}).ieeeAddress === id);
  if (!device) throw new Error('Air conditioner not found');
  return device;
}

module.exports = {
  // GET /?ids=a,b   ->  status of the chosen air conditioners (all of them when no ids are given)
  async getAircos({ homey, query }) {
    const ids = String((query && query.ids) || '').split(',').map((s) => s.trim()).filter(Boolean);
    let devices = getDevices(homey);
    if (ids.length) {
      // keep the order the user picked
      devices = ids.map((id) => devices.find((d) => (d.getData() || {}).ieeeAddress === id)).filter(Boolean);
    }
    const labels = {};
    MODES.forEach((mode) => { labels[mode] = homey.__(`status.modes.${mode}`); });
    return {
      labels,
      texts: {
        empty: homey.__('widget.empty'),
        unavailable: homey.__('widget.unavailable'),
        fan: homey.__('widget.fan'),
        eco: homey.__('widget.eco'),
        boost: homey.__('widget.boost'),
        activity: homey.__('widget.activity'),
        swing: homey.__('widget.swing'),
      },
      aircos: devices.map((d) => d.getStatusSummary()),
    };
  },

  // POST /control   { id, action: 'mode' | 'fan' | 'eco' | 'boost' | 'activity' | 'swing' | 'target', value }
  async control({ homey, body }) {
    const { id, action, value } = body || {};
    const device = findDevice(homey, id);

    if (action === 'mode') {
      if (!MODES.includes(value)) throw new Error('Unknown mode');
      if (value === 'off') await device.triggerCapabilityListener('onoff', false);
      else await device.triggerCapabilityListener('ac_mode', value);
    } else if (action === 'fan') {
      if (!FAN_SPEEDS.includes(String(value))) throw new Error('Unknown fan speed');
      await device.triggerCapabilityListener('ac_fan_speed', String(value));
    } else if (['eco', 'boost', 'activity', 'swing'].includes(action)) {
      await device.triggerCapabilityListener(`ac_${action}`, !!value);
    } else if (action === 'target') {
      await device.setTargetTemperature(device.getStatusSummary().mainKind, Number(value));
    } else {
      throw new Error('Unknown action');
    }
    return device.getStatusSummary();
  },
};
