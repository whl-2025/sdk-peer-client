const fs = require('fs');
const path = require('path');

/**
 * 多层覆盖式的分层配置管理器
 * 支持：文件、环境变量、程序参数、内存设置
 */
class ConfigManager {
  constructor() {
    this.config = {};
    this.loadOrder = ['file', 'env', 'args', 'memory'];
  }

  /**
   * 从文件加载配置
   */
  loadFromFile(filePath) {
    try {
      const configFile = path.resolve(filePath);
      if (fs.existsSync(configFile)) {
        const fileConfig = JSON.parse(fs.readFileSync(configFile, 'utf8'));
        this.config = { ...this.config, ...fileConfig };
        console.log('Configuration loaded from file:', filePath);
      }
    } catch (error) {
      console.error('Failed to load config from file:', error);
    }
    return this;
  }

  /**
   * 从环境变量加载配置
   * 环境变量格式: FABRIC_CHANNEL_NAME, FABRIC_CHAINCODE_NAME 等
   */
  loadFromEnv(prefix = 'FABRIC_') {
    try {
      Object.keys(process.env).forEach(key => {
        if (key.startsWith(prefix)) {
          const configKey = key.substring(prefix.length).toLowerCase();
          const value = process.env[key];
          
          // 尝试解析 JSON 值
          try {
            this.config[configKey] = JSON.parse(value);
          } catch {
            this.config[configKey] = value;
          }
        }
      });
      console.log('Configuration loaded from environment variables');
    } catch (error) {
      console.error('Failed to load config from env:', error);
    }
    return this;
  }

  /**
   * 从程序参数加载配置
   * 参数格式: --channelName=mychannel --chaincodeName=mycc
   */
  loadFromArgs() {
    try {
      const args = process.argv.slice(2);
      args.forEach(arg => {
        if (arg.startsWith('--')) {
          const [key, value] = arg.substring(2).split('=');
          if (key && value) {
            // 尝试解析 JSON 值
            try {
              this.config[key] = JSON.parse(value);
            } catch {
              this.config[key] = value;
            }
          }
        }
      });
      console.log('Configuration loaded from program arguments');
    } catch (error) {
      console.error('Failed to load config from args:', error);
    }
    return this;
  }

  /**
   * 设置内存配置（最高优先级）
   */
  set(key, value) {
    this.config[key] = value;
    return this;
  }

  /**
   * 获取配置值
   */
  get(key, defaultValue = null) {
    return this.config[key] !== undefined ? this.config[key] : defaultValue;
  }

  /**
   * 获取所有配置
   */
  getAll() {
    return { ...this.config };
  }

  /**
   * 加载所有配置源（按优先级）
   */
  loadAll(configFile = './config.json') {
    this.loadFromFile(configFile)
        .loadFromEnv()
        .loadFromArgs();
    return this;
  }
}

module.exports = ConfigManager;
