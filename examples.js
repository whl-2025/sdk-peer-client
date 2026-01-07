const FabricClient = require('./fabric-client');
const ConfigManager = require('./config-manager');

/**
 * 完整的使用示例集合
 */

// 示例 1: 创建通道
async function example1_createChannel() {
  const config = new ConfigManager().loadAll().getAll();
  const client = new FabricClient(config);
  await client.initialize();
  
  await client.createChannel('mychannel', './channel-artifacts/channel.tx');
}

// 示例 2: 加入通道
async function example2_joinChannel() {
  const config = new ConfigManager().loadAll().getAll();
  const client = new FabricClient(config);
  await client.initialize();
  
  await client.joinChannel('mychannel');
}

// 示例 3: 安装链码
async function example3_installChaincode() {
  const config = new ConfigManager().loadAll().getAll();
  const client = new FabricClient(config);
  await client.initialize();
  
  await client.installChaincode(
    'mycc',
    'github.com/chaincode/example',
    'v1.0'
  );
}

// 示例 4: 实例化链码
async function example4_instantiateChaincode() {
  const config = new ConfigManager().loadAll().getAll();
  const client = new FabricClient(config);
  await client.initialize();
  await client.joinChannel('mychannel');
  
  const policy = {
    identities: [
      { role: { name: 'member', mspId: 'Org1MSP' } },
      { role: { name: 'member', mspId: 'Org2MSP' } }
    ],
    policy: {
      '2-of': [{ 'signed-by': 0 }, { 'signed-by': 1 }]
    }
  };
  
  await client.instantiateChaincode(
    'mycc',
    'v1.0',
    'init',
    ['a', '100', 'b', '200'],
    policy
  );
}

// 示例 5: 提交交易并监听事件
async function example5_submitTransactionWithEvent() {
  const config = new ConfigManager().loadAll().getAll();
  const client = new FabricClient(config);
  await client.initialize();
  await client.joinChannel('mychannel');
  
  // 提交交易
  const txResult = await client.submitTransaction(
    'mycc',
    'invoke',
    ['a', 'b', '10']
  );
  
  console.log('交易 ID:', txResult.txId);
  
  // 监听交易事件
  const eventResult = await client.listenTransactionEvent(txResult.txId);
  console.log('交易已提交到区块:', eventResult.blockNum);
  console.log('交易状态:', eventResult.code);
}

// 示例 6: 查询链码
async function example6_queryChaincode() {
  const config = new ConfigManager().loadAll().getAll();
  const client = new FabricClient(config);
  await client.initialize();
  await client.joinChannel('mychannel');
  
  const result = await client.queryChaincode('mycc', 'query', ['a']);
  console.log('查询结果:', result);
}

// 示例 7: 查询区块链信息
async function example7_queryBlockchainInfo() {
  const config = new ConfigManager().loadAll().getAll();
  const client = new FabricClient(config);
  await client.initialize();
  await client.joinChannel('mychannel');
  
  // 查询通道高度
  const height = await client.queryChannelHeight();
  console.log('通道高度:', height);
  
  // 查询创世区块
  const genesisBlock = await client.queryBlockByNumber(0);
  console.log('创世区块:', genesisBlock);
  
  // 查询最新区块
  const latestBlockNum = parseInt(height) - 1;
  const latestBlock = await client.queryBlockByNumber(latestBlockNum);
  console.log('最新区块:', latestBlock);
}

// 示例 8: 查询通道和链码信息
async function example8_queryChannelAndChaincode() {
  const config = new ConfigManager().loadAll().getAll();
  const client = new FabricClient(config);
  await client.initialize();
  await client.joinChannel('mychannel');
  
  // 查询所有通道
  const channels = await client.queryChannels();
  console.log('所有通道:', channels);
  
  // 查询已安装的链码
  const installedChaincodes = await client.queryInstalledChaincodes();
  console.log('已安装的链码:', installedChaincodes);
  
  // 查询已实例化的链码
  const instantiatedChaincodes = await client.queryInstantiatedChaincodes();
  console.log('已实例化的链码:', instantiatedChaincodes);
}

// 示例 9: 通过交易 ID 查询
async function example9_queryByTransactionId() {
  const config = new ConfigManager().loadAll().getAll();
  const client = new FabricClient(config);
  await client.initialize();
  await client.joinChannel('mychannel');
  
  const txId = 'your-transaction-id-here';
  const transaction = await client.queryTransactionById(txId);
  console.log('交易详情:', transaction);
}

// 示例 10: 监听所有类型的事件
async function example10_listenAllEvents() {
  const config = new ConfigManager().loadAll().getAll();
  const client = new FabricClient(config);
  await client.initialize();
  await client.joinChannel('mychannel');
  
  // 连接事件中心
  client.connectEventHub();
  
  // 监听区块事件
  client.listenBlockEvents(
    (block) => {
      console.log('收到区块:', block.number);
      console.log('交易数量:', block.data.data.length);
    },
    (error) => {
      console.error('区块事件错误:', error);
    }
  );
  
  // 监听链码自定义事件
  client.listenChaincodeEvent(
    'mycc',
    'myCustomEvent',
    (event, blockNum, txId, status) => {
      console.log('收到自定义事件:', event.event_name);
      console.log('事件负载:', event.payload.toString());
      console.log('区块号:', blockNum);
      console.log('交易 ID:', txId);
      console.log('状态:', status);
    },
    (error) => {
      console.error('链码事件错误:', error);
    }
  );
  
  // 保持连接
  console.log('正在监听事件...');
  await new Promise(resolve => setTimeout(resolve, 60000)); // 监听 1 分钟
  
  // 断开连接
  client.disconnectEventHub();
}

// 示例 11: 使用 TLS 连接
async function example11_tlsConnection() {
  const config = new ConfigManager().loadAll().getAll();
  
  // 确保配置中包含 TLS 证书路径
  config.orderer.url = 'grpcs://localhost:7050';
  config.peer.url = 'grpcs://localhost:7051';
  
  const client = new FabricClient(config);
  await client.initialize();
  await client.joinChannel('mychannel');
  
  console.log('TLS 连接建立成功');
}

// 示例 12: 使用非 TLS 连接
async function example12_nonTlsConnection() {
  const config = new ConfigManager().loadAll().getAll();
  
  // 使用非 TLS 连接
  config.orderer.url = 'grpc://localhost:7050';
  config.peer.url = 'grpc://localhost:7051';
  config.orderer.tlsCert = null;
  config.peer.tlsCert = null;
  
  const client = new FabricClient(config);
  await client.initialize();
  await client.joinChannel('mychannel');
  
  console.log('非 TLS 连接建立成功');
}

// 导出所有示例
module.exports = {
  example1_createChannel,
  example2_joinChannel,
  example3_installChaincode,
  example4_instantiateChaincode,
  example5_submitTransactionWithEvent,
  example6_queryChaincode,
  example7_queryBlockchainInfo,
  example8_queryChannelAndChaincode,
  example9_queryByTransactionId,
  example10_listenAllEvents,
  example11_tlsConnection,
  example12_nonTlsConnection
};
