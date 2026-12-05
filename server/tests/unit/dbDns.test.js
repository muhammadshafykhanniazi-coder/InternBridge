const { dnsServersFor } = require('../../src/config/db');

describe('DNS servers for MongoDB Atlas (mongodb+srv)', () => {
  test('local mongodb:// addresses keep the system DNS', () => {
    expect(dnsServersFor('mongodb://127.0.0.1:27017/internbridge')).toBeNull();
  });

  test('srv addresses use public DNS by default, or the DNS_SERVERS list', () => {
    const srv = 'mongodb+srv://u:p@cluster0.abc.mongodb.net/internbridge';
    expect(dnsServersFor(srv, undefined)).toEqual(['8.8.8.8', '1.1.1.1']);
    expect(dnsServersFor(srv, ' 9.9.9.9 , 8.8.4.4 ')).toEqual(['9.9.9.9', '8.8.4.4']);
    expect(dnsServersFor(srv, 'system')).toBeNull();
  });
});
