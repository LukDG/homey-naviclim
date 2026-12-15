'use strict';

// Zigbee manufacturer code of Atlantic Group, used for its manufacturer-specific attributes
// (quiet fan, louver position). 4699 (0x125B) matches ZBEE_MFG_CODE_ATLANTIC_GROUP in the
// Wireshark Zigbee dissector (packet-zbee.h), so the value is confirmed as the Atlantic Group code.
// What is still unverified on hardware is whether the louver / quiet-fan attributes work with it.
module.exports.ATLANTIC_MANUFACTURER_CODE = 4699;
