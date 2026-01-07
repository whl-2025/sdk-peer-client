const winston = require('winston');

/**
 * 日志记录工具
 * 使用内置的 winston，可被 log4js 和 bunyan 等覆盖
 */
class Logger {
  constructor(options = {}) {
    this.logLevel = options.logLevel || 'info';
    this.logFile = options.logFile || 'fabric-client.log';
    
    // 创建 winston logger
    this.logger = winston.createLogger({
      level: this.logLevel,
      format: winston.format.combine(
        winston.format.timestamp({
          format: 'YYYY-MM-DD HH:mm:ss'
        }),
        winston.format.errors({ stack: true }),
        winston.format.splat(),
        winston.format.json()
      ),
      defaultMeta: { service: 'fabric-client' },
      transports: [
        // 写入所有日志到文件
        new winston.transports.File({ 
          filename: this.logFile,
          maxsize: 5242880, // 5MB
          maxFiles: 5
        }),
        // 写入所有 error 级别日志到单独文件
        new winston.transports.File({ 
          filename: 'error.log', 
          level: 'error',
          maxsize: 5242880,
          maxFiles: 5
        })
      ]
    });

    // 如果不是生产环境，同时输出到控制台
    if (process.env.NODE_ENV !== 'production') {
      this.logger.add(new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.simple()
        )
      }));
    }
  }

  /**
   * 使用自定义 logger 覆盖（如 log4js 或 bunyan）
   */
  setCustomLogger(customLogger) {
    this.logger = customLogger;
  }

  debug(message, meta = {}) {
    this.logger.debug(message, meta);
  }

  info(message, meta = {}) {
    this.logger.info(message, meta);
  }

  warn(message, meta = {}) {
    this.logger.warn(message, meta);
  }

  error(message, meta = {}) {
    this.logger.error(message, meta);
  }

  /**
   * 使用 log4js 的示例配置
   */
  static configureLog4js() {
    const log4js = require('log4js');
    log4js.configure({
      appenders: {
        file: { 
          type: 'file', 
          filename: 'fabric-client-log4js.log',
          maxLogSize: 5242880,
          backups: 5
        },
        console: { type: 'console' }
      },
      categories: {
        default: { 
          appenders: ['file', 'console'], 
          level: 'info' 
        }
      }
    });
    return log4js.getLogger('fabric-client');
  }
}

module.exports = Logger;
