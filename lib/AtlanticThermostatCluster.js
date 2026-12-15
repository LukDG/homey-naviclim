'use strict';

// Thermostat cluster (0x0201) extended with the Atlantic/Naviclim louver position
// attribute. Attribute id 17011 (0x4273), enum8, manufacturer specific.
// Source: Zigbee2MQTT converter for "Adapter Zigbee FUJITSU" (zigbee-herdsman-converters).
const { Cluster, ThermostatCluster, ZCLDataTypes } = require('zigbee-clusters');
const { ATLANTIC_MANUFACTURER_CODE } = require('./constants');

class AtlanticThermostatCluster extends ThermostatCluster {

  static get ATTRIBUTES() {
    return {
      ...super.ATTRIBUTES,
      acLouverPosition: {
        id: 17011,
        type: ZCLDataTypes.enum8({
          quarter_open: 1, half_open: 2, three_quarters_open: 3, fully_open: 4,
        }),
        manufacturerId: ATLANTIC_MANUFACTURER_CODE,
      },
      // Atlantic/Naviclim extras (manufacturer specific, write-only; the module never reports them back).
      // Source: Zigbee2MQTT converter (atlantic.ts): swing 0x4274 boolean, boost 0x4270 boolean, activity 0x4275 enum8 (0 = off, 1 = on).
      acSwing: { id: 17012, type: ZCLDataTypes.bool, manufacturerId: ATLANTIC_MANUFACTURER_CODE },
      acBoost: { id: 17008, type: ZCLDataTypes.bool, manufacturerId: ATLANTIC_MANUFACTURER_CODE },
      acActivity: {
        id: 17013,
        type: ZCLDataTypes.enum8({ off: 0, on: 1 }),
        manufacturerId: ATLANTIC_MANUFACTURER_CODE,
      },
      // Standard ZCL "programming operation mode" (0x0025, bitmap8) that zigbee-clusters does not define.
      // bit 0 schedule, bit 1 auto/recovery, bit 2 economy. The Naviclim module uses the economy bit (value 4) for "eco".
      programingOperMode: {
        id: 37,
        type: ZCLDataTypes.map8('schedule', 'auto', 'economy'),
      },
    };
  }

}

Cluster.addCluster(AtlanticThermostatCluster);

module.exports = AtlanticThermostatCluster;
