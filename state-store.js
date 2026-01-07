const Client = require('fabric-client');
const path = require('path');

/**
 * 可插式状态存储接口
 * 用于持续性状态缓存，比如用户信息
 */
class StateStoreManager {
  /**
   * 创建基于文件的状态存储
   */
  static async createFileStore(storePath = './hfc-key-store') {
    try {
      const stateStore = await Client.newDefaultKeyValueStore({
        path: path.resolve(storePath)
      });
      console.log('File-based state store created at:', storePath);
      return stateStore;
    } catch (error) {
      console.error('Failed to create file-based state store:', error);
      throw error;
    }
  }

  /**
   * 创建基于 CouchDB 的状态存储
   * 与 CouchDB 数据库和 IBM Cloudant 兼容
   */
  static async createCouchDBStore(options = {}) {
    try {
      const couchDBOptions = {
        url: options.url || 'http://localhost:5984',
        name: options.name || 'fabric-client-kv-store',
        ...options
      };

      // 注意：需要安装 fabric-client-couchdb-store 包
      // const CouchDBKeyValueStore = require('fabric-client/lib/impl/CouchDBKeyValueStore.js');
      
      console.log('CouchDB-based state store configuration:', couchDBOptions);
      
      // 实际实现需要使用 CouchDB 客户端
      // 这里提供配置示例
      return {
        type: 'couchdb',
        config: couchDBOptions,
        // 实际的 CouchDB 存储实现
      };
    } catch (error) {
      console.error('Failed to create CouchDB-based state store:', error);
      throw error;
    }
  }

  /**
   * 创建自定义状态存储
   * 实现 KeyValueStore 接口
   */
  static createCustomStore(implementation) {
    // 自定义存储必须实现以下方法：
    // - getValue(name)
    // - setValue(name, value)
    
    console.log('Custom state store created');
    return implementation;
  }
}

/**
 * CouchDB 状态存储示例实现
 */
class CouchDBStateStore {
  constructor(options) {
    this.url = options.url;
    this.dbName = options.name;
    // 初始化 CouchDB 连接
  }

  async getValue(name) {
    // 从 CouchDB 获取值
    console.log('Getting value from CouchDB:', name);
  }

  async setValue(name, value) {
    // 向 CouchDB 设置值
    console.log('Setting value in CouchDB:', name);
  }
}

module.exports = {
  StateStoreManager,
  CouchDBStateStore
};
