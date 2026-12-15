'use strict';

const Homey = require('homey');
const logger = require('./lib/logger');

class NaviclimApp extends Homey.App {

  async onInit() {
    logger.attach(this, 'app');

    this.homey.flow
      .getActionCard('set-ac-mode')
      .registerRunListener(async ({ device, mode }) => device.setMode(mode));

    this.homey.flow
      .getActionCard('set-ac-fan-speed')
      .registerRunListener(async ({ device, speed }) => device.setFanSpeed(speed));

    this.homey.flow
      .getActionCard('set-ac-louver')
      .registerRunListener(async ({ device, position }) => device.setLouver(position));


    this.homey.flow
      .getActionCard('set-ac-target-cooling')
      .registerRunListener(async ({ device, temperature }) => device.setTargetTemperature('cooling', temperature));

    this.homey.flow
      .getActionCard('set-ac-target-heating')
      .registerRunListener(async ({ device, temperature }) => device.setTargetTemperature('heating', temperature));

    this._registerWidgets();

    this.logInfo('Naviclim AC app started');
  }

  // Dashboard widget: the "Air conditioner 1..4" settings suggest the air conditioners of this app.
  _registerWidgets() {
    try {
      const widget = this.homey.dashboards.getWidget('ac-overview');
      ['device_1', 'device_2', 'device_3', 'device_4'].forEach((setting) => {
        widget.registerSettingAutocompleteListener(setting, async (query) => {
          const q = String(query || '').toLowerCase();
          return this.homey.drivers.getDriver('naviclim-ac').getDevices()
            .map((device) => ({ name: device.getName(), id: (device.getData() || {}).ieeeAddress }))
            .filter((item) => item.id && item.name.toLowerCase().includes(q));
        });
      });
    } catch (err) {
      this.logError('Widgets are not available on this Homey:', err.message);
    }
  }

}

module.exports = NaviclimApp;
