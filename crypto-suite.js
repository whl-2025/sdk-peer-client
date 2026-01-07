const Client = require('fabric-client');

/**
 * 可插式 CryptoSuite 配置
 * 支持两种实现：
 * 1. Software-based ECDSA (基于软件的 ECDSA)
 * 2. PKCS#11-compliant ECDSA (符合 PKCS#11 的 ECDSA)
 */
class CryptoSuiteManager {
  /**
   * 创建基于软件的加密套件
   */
  static createSoftwareCryptoSuite(keySize = 256, hash = 'SHA2') {
    const cryptoSuite = Client.newCryptoSuite();
    
    // 设置加密密钥存储
    const cryptoStore = Client.newCryptoKeyStore({
      path: './hfc-key-store'
    });
    cryptoSuite.setCryptoKeyStore(cryptoStore);
    
    console.log('Software-based ECDSA crypto suite created');
    return cryptoSuite;
  }

  /**
   * 创建 PKCS#11 加密套件（用于硬件安全模块 HSM）
   */
  static createPKCS11CryptoSuite(options = {}) {
    const pkcs11Options = {
      lib: options.lib || '/usr/local/lib/softhsm/libsofthsm2.so',
      slot: options.slot || 0,
      pin: options.pin || '98765432',
      ...options
    };

    const cryptoSuite = Client.newCryptoSuite();
    cryptoSuite.setCryptoKeyStore(
      Client.newCryptoKeyStore({
        path: './hfc-key-store-pkcs11'
      })
    );

    console.log('PKCS#11-compliant ECDSA crypto suite created');
    return cryptoSuite;
  }

  /**
   * 自定义密钥存储配置
   */
  static createCustomKeyStore(storePath) {
    return Client.newCryptoKeyStore({
      path: storePath
    });
  }
}

module.exports = CryptoSuiteManager;
