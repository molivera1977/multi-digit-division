/* ⚠️ ROSTER SYNC — keep identical to the Teacher Dashboard ROSTER and every other student-facing activity. */
(function () {
  'use strict';
  var ROSTER = [
    { name: "Mr. O (Teacher)",           id: "9377" },
    { name: "Avery, Jo'Von",             id: "10053632" },
    { name: "Belasquez Bonilla, Eduin",  id: "10058674" },
    { name: "Castaneda, Kelvin",         id: "10053248" },
    { name: "Chicas-Santos, Allison",    id: "10066737" },
    { name: "Collado, Roniel",           id: "10060249" },
    { name: "Dejesus, Michael",          id: "10049434" },
    { name: "Dock, Fakeem",              id: "10059720" },
    { name: "Douglas, Isaac",            id: "10070979" },
    { name: "Douglas, Iyana",            id: "10070980" },
    { name: "Dumphrey, Christopher",     id: "10060696" },
    { name: "Flores, Kiara",             id: "10052834" },
    { name: "Johnson, Destiny",          id: "10052926" },
    { name: "Jones, Tahji",              id: "10060315" },
    { name: "Lawrence, Eric",            id: "10057451" },
    { name: "Madero, Jovany",            id: "10076374" },
    { name: "Pettway, Lanaura",          id: "10060616" },
    { name: "Polanco Soriano, Thiara",   id: "10060503" },
    { name: "Roberts, Robyn",            id: "10060925" },
    { name: "Rodriguez-Jimenez, Marcos", id: "10048936" },
    { name: "Rojas, Alanie",             id: "10076388" },
    { name: "Sanchez Rodriguez, Johanelyz", id: "10076767" },
    { name: "Vega, Taishmara",           id: "10054043" },
    { name: "Watts, Autumn",             id: "10039032" },
    { name: "Zelaya-Osorto, Nazareth",   id: "10053626" }
  ];
  var GUEST_SLOTS = {
    '937701': 'Guest 1', '937702': 'Guest 2', '937703': 'Guest 3',
    '937704': 'Guest 4', '937705': 'Guest 5', '937706': 'Guest 6',
    '937707': 'Guest 7', '937708': 'Guest 8', '937709': 'Guest 9',
    '937710': 'Guest 10'
  };
  window.MP = window.MP || {};
  window.MP.roster = { ROSTER: ROSTER, GUEST_SLOTS: GUEST_SLOTS, TEACHER_NAME: 'Mr. O (Teacher)' };
})();
