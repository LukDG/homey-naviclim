'use strict';

const { ZigBeeDriver } = require('homey-zigbeedriver');
const logger = require('../../lib/logger');

class NaviclimAcDriver extends ZigBeeDriver {

  async onInit() {
    logger.attach(this, 'driver');
    await super.onInit();
    this.logInfo('Naviclim AC driver initialised');
  }

}

module.exports = NaviclimAcDriver;
