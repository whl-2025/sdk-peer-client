const FabricClient = require('./fabric-client');
const ConfigManager = require('./config-manager');
const Logger = require('./logger');
const { StateStoreManager } = require('./state-store');
const CryptoSuiteManager = require('./crypto-suite');

/**
 * Fabric Client SDK 使用示例
 * 演示所有功能的完整流程
 */
async function main() {
  try {
    // 1. 初始化配置管理器（多层覆盖式配置）
    console.log('\n=== 1. 初始化配置 ===');
    const configManager = new ConfigManager();
    configManager.loadAll('./config.json');
    const config = configManager.getAll();
    console.log('配置加载完成');

    // 2. 初始化日志记录器
    console.log('\n=== 2. 初始化日志记录器 ===');
    const logger = new Logger({
      logLevel: 'info',
      logFile: 'fabric-client.log'
    });
    logger.info('Fabric Client SDK 启动');

    // 3. 初始化 Fabric 客户端
    console.log('\n=== 3. 初始化 Fabric 客户端 ===');
    const fabricClient = new FabricClient(config);
    await fabricClient.initialize();

    // 4. 创建通道（如果需要）
    console.log('\n=== 4. 创建通道 ===');
    // await fabricClient.createChannel(config.channelName, './channel.tx');

    // 5. 加入通道
    console.log('\n=== 5. 加入通道 ===');
    // await fabricClient.joinChannel(config.channelName);

    // 6. 安装链码
    console.log('\n=== 6. 安装链码 ===');
    // await fabricClient.installChaincode(
    //   config.chaincodeName,
    //   config.chaincodePath,
    //   config.chaincodeVersion
    // );

    // 7. 实例化链码
    console.log('\n=== 7. 实例化链码 ===');
    // const endorsementPolicy = {
    //   identities: [
    //     { role: { name: 'member', mspId: 'Org1MSP' } }
    //   ],
    //   policy: {
    //     '1-of': [{ 'signed-by': 0 }]
    //   }
    // };
    // await fabricClient.instantiateChaincode(
    //   config.chaincodeName,
    //   config.chaincodeVersion,
    //   'init',
    //   ['a', '100', 'b', '200'],
    //   endorsementPolicy
    // );

    // 8. 提交交易
    console.log('\n=== 8. 提交交易 ===');
    // const txResult = await fabricClient.submitTransaction(
    //   config.chaincodeName,
    //   'invoke',
    //   ['a', 'b', '10']
    // );
    // logger.info('交易提交成功', { txId: txResult.txId });

    // 9. 监听交易事件
    console.log('\n=== 9. 监听交易事件 ===');
    // await fabricClient.listenTransactionEvent(txResult.txId);

    // 10. 查询链码状态
    console.log('\n=== 10. 查询链码状态 ===');
    // const queryResult = await fabricClient.queryChaincode(
    //   config.chaincodeName,
    //   'query',
    //   ['a']
    // );
    // logger.info('查询结果', { result: queryResult });

    // 11. 查询通道高度
    console.log('\n=== 11. 查询通道高度 ===');
    // const height = await fabricClient.queryChannelHeight();
    // logger.info('通道高度', { height });

    // 12. 查询区块（按编号）
    console.log('\n=== 12. 查询区块 ===');
    // const block = await fabricClient.queryBlockByNumber(0);

    // 13. 查询所有通道
    console.log('\n=== 13. 查询所有通道 ===');
    // const channels = await fabricClient.queryChannels();

    // 14. 查询已安装的链码
    console.log('\n=== 14. 查询已安装的链码 ===');
    // const installedChaincodes = await fabricClient.queryInstalledChaincodes();

    // 15. 查询已实例化的链码
    console.log('\n=== 15. 查询已实例化的链码 ===');
    // const instantiatedChaincodes = await fabricClient.queryInstantiatedChaincodes();

    // 16. 查询通道配置
    console.log('\n=== 16. 查询通道配置 ===');
    // const channelConfig = await fabricClient.queryChannelConfig();

    // 17. 连接事件中心并监听事件
    console.log('\n=== 17. 监听区块事件 ===');
    // fabricClient.connectEventHub();
    // fabricClient.listenBlockEvents(
    //   (block) => {
    //     logger.info('收到区块事件', { blockNumber: block.number });
    //   },
    //   (error) => {
    //     logger.error('区块事件错误', { error });
    //   }
    // );

    // 18. 监听链码自定义事件
    console.log('\n=== 18. 监听链码自定义事件 ===');
    // fabricClient.listenChaincodeEvent(
    //   config.chaincodeName,
    //   'myEvent',
    //   (event, blockNum, txId, status) => {
    //     logger.info('收到链码事件', { 
    //       eventName: event.event_name,
    //       blockNum,
    //       txId,
    //       status
    //     });
    //   },
    //   (error) => {
    //     logger.error('链码事件错误', { error });
    //   }
    // );

    console.log('\n=== Fabric Client SDK 示例完成 ===');
    console.log('注意：实际使用时需要取消注释相应的代码段');
    
  } catch (error) {
    console.error('执行失败:', error);
    process.exit(1);
  }
}

// 运行示例
if (require.main === module) {
  main();
}

module.exports = { main };
