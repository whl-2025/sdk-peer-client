# Hyperledger Fabric Client SDK - Node.js 完整实现

基于 Hyperledger Fabric SDK 的完整客户端实现，包含所有核心功能。

## 📦 两种实现方案

本项目提供两种实现方案：

### 方案 1：fabric-network 2.x（推荐）✅
- **文件**: `fabric-network-client.js`, `index-network.js`
- **优点**: 无需编译，使用纯 JavaScript 的 `@grpc/grpc-js`
- **适用**: 所有平台，特别是 Windows
- **运行**: `node index-network.js`

### 方案 2：fabric-client 1.4（传统方案）
- **文件**: `fabric-client.js`, `index.js`
- **优点**: 更底层的 API，更多控制
- **缺点**: 需要编译 grpc 模块（Windows 上较困难）
- **运行**: `node index.js`

> 💡 **Windows 用户推荐使用方案 1**，详见 [INSTALL.md](./INSTALL.md)

## 功能特性

### 1. 通道管理
- ✅ 创建新通道
- ✅ 将通道信息发送给节点用于加入

### 2. 链码管理
- ✅ 在节点上安装链码
- ✅ 在通道中实例化链码（提议 + 交易）
- ✅ 提交交易（提议 + 交易）
- ✅ 查询链码的最新状态

### 3. 查询功能
- ✅ 查询通道长度（区块高度）
- ✅ 通过区块编号查询
- ✅ 通过区块 hash 值查询
- ✅ 查询节点所在的所有通道
- ✅ 查询节点中安装的所有链码
- ✅ 查询通道中的所有实例化链码
- ✅ 通过事务 ID 查询
- ✅ 查询通道的配置数据

### 4. 事件监控
- ✅ 连接节点的事件流
- ✅ 监听区块事件
- ✅ 监听交易事件并确定交易是否成功提交
- ✅ 监听链码产生的自定义事件

### 5. 高级特性
- ✅ 序列化用户对象及其签名功能
- ✅ 多层覆盖式的分层配置设置（文件、环境变量、程序参数、内存设置）
- ✅ 使用内置的日志记录器（winston），可被 log4js 和 bunyan 覆盖
- ✅ 可插式 CryptoSuite 接口（Software-based ECDSA 和 PKCS#11-compliant ECDSA）
- ✅ 可插式状态存储接口（基于文件和 CouchDB）
- ✅ 自定义密钥存储
- ✅ 支持 TLS (grpcs://) 和非 TLS (grpc://) 连接

## 项目结构

```
.
├── package.json              # 项目依赖
├── config.json              # 配置文件
├── fabric-client.js         # Fabric 客户端核心类
├── config-manager.js        # 多层配置管理器
├── logger.js                # 日志记录工具
├── state-store.js           # 状态存储管理
├── crypto-suite.js          # 加密套件管理
├── index.js                 # 主入口文件
├── examples.js              # 使用示例集合
└── README.md                # 本文档
```

## 安装

```bash
npm install
```

## 配置

### 1. 文件配置 (config.json)

```json
{
  "channelName": "mychannel",
  "chaincodeName": "mycc",
  "chaincodeVersion": "v1",
  "chaincodePath": "github.com/chaincode/example",
  "orderer": {
    "url": "grpcs://localhost:7050",
    "tlsCert": "./crypto-config/ordererOrganizations/example.com/orderers/orderer.example.com/tls/ca.crt"
  },
  "peer": {
    "url": "grpcs://localhost:7051",
    "eventUrl": "grpcs://localhost:7053",
    "tlsCert": "./crypto-config/peerOrganizations/org1.example.com/peers/peer0.org1.example.com/tls/ca.crt"
  }
}
```

### 2. 环境变量配置

```bash
export FABRIC_CHANNEL_NAME=mychannel
export FABRIC_CHAINCODE_NAME=mycc
export FABRIC_CHAINCODE_VERSION=v1
```

### 3. 程序参数配置

```bash
node index.js --channelName=mychannel --chaincodeName=mycc
```

### 4. 内存配置

```javascript
const configManager = new ConfigManager();
configManager.set('channelName', 'mychannel');
```

配置优先级：内存设置 > 程序参数 > 环境变量 > 文件

## 使用示例

### 基本使用

```javascript
const FabricClient = require('./fabric-client');
const ConfigManager = require('./config-manager');

async function main() {
  // 加载配置
  const config = new ConfigManager().loadAll().getAll();
  
  // 初始化客户端
  const client = new FabricClient(config);
  await client.initialize();
  
  // 加入通道
  await client.joinChannel('mychannel');
  
  // 提交交易
  const txResult = await client.submitTransaction(
    'mycc',
    'invoke',
    ['a', 'b', '10']
  );
  
  // 监听交易事件
  await client.listenTransactionEvent(txResult.txId);
  
  // 查询状态
  const result = await client.queryChaincode('mycc', 'query', ['a']);
  console.log('查询结果:', result);
}

main();
```

### 创建通道

```javascript
await client.createChannel('mychannel', './channel.tx');
```

### 安装链码

```javascript
await client.installChaincode(
  'mycc',
  'github.com/chaincode/example',
  'v1.0'
);
```

### 实例化链码

```javascript
const policy = {
  identities: [
    { role: { name: 'member', mspId: 'Org1MSP' } }
  ],
  policy: {
    '1-of': [{ 'signed-by': 0 }]
  }
};

await client.instantiateChaincode(
  'mycc',
  'v1.0',
  'init',
  ['a', '100', 'b', '200'],
  policy
);
```

### 提交交易

```javascript
const txResult = await client.submitTransaction(
  'mycc',
  'invoke',
  ['a', 'b', '10']
);
console.log('交易 ID:', txResult.txId);
```

### 查询链码

```javascript
const result = await client.queryChaincode('mycc', 'query', ['a']);
console.log('查询结果:', result);
```

### 查询区块链信息

```javascript
// 查询通道高度
const height = await client.queryChannelHeight();

// 查询区块（按编号）
const block = await client.queryBlockByNumber(0);

// 查询区块（按 hash）
const blockByHash = await client.queryBlockByHash(blockHash);

// 查询所有通道
const channels = await client.queryChannels();

// 查询已安装的链码
const installedChaincodes = await client.queryInstalledChaincodes();

// 查询已实例化的链码
const instantiatedChaincodes = await client.queryInstantiatedChaincodes();

// 通过交易 ID 查询
const transaction = await client.queryTransactionById(txId);

// 查询通道配置
const channelConfig = await client.queryChannelConfig();
```

### 事件监听

```javascript
// 连接事件中心
client.connectEventHub();

// 监听区块事件
client.listenBlockEvents(
  (block) => {
    console.log('收到区块:', block.number);
  },
  (error) => {
    console.error('错误:', error);
  }
);

// 监听交易事件
await client.listenTransactionEvent(txId);

// 监听链码自定义事件
client.listenChaincodeEvent(
  'mycc',
  'myEvent',
  (event, blockNum, txId, status) => {
    console.log('收到事件:', event.event_name);
  },
  (error) => {
    console.error('错误:', error);
  }
);

// 断开连接
client.disconnectEventHub();
```

## 日志记录

### 使用内置 Winston

```javascript
const Logger = require('./logger');

const logger = new Logger({
  logLevel: 'info',
  logFile: 'fabric-client.log'
});

logger.info('信息日志');
logger.error('错误日志');
```

### 使用 log4js

```javascript
const Logger = require('./logger');
const log4jsLogger = Logger.configureLog4js();

log4jsLogger.info('使用 log4js 记录日志');
```

## 加密套件

### Software-based ECDSA

```javascript
const CryptoSuiteManager = require('./crypto-suite');
const cryptoSuite = CryptoSuiteManager.createSoftwareCryptoSuite();
client.client.setCryptoSuite(cryptoSuite);
```

### PKCS#11-compliant ECDSA

```javascript
const cryptoSuite = CryptoSuiteManager.createPKCS11CryptoSuite({
  lib: '/usr/local/lib/softhsm/libsofthsm2.so',
  slot: 0,
  pin: '98765432'
});
client.client.setCryptoSuite(cryptoSuite);
```

## 状态存储

### 基于文件的存储

```javascript
const { StateStoreManager } = require('./state-store');
const stateStore = await StateStoreManager.createFileStore('./hfc-key-store');
client.client.setStateStore(stateStore);
```

### 基于 CouchDB 的存储

```javascript
const couchDBStore = await StateStoreManager.createCouchDBStore({
  url: 'http://localhost:5984',
  name: 'fabric-client-kv-store'
});
```

## TLS 连接

### 使用 TLS (grpcs://)

```javascript
const config = {
  orderer: {
    url: 'grpcs://localhost:7050',
    tlsCert: './path/to/tls/ca.crt'
  },
  peer: {
    url: 'grpcs://localhost:7051',
    tlsCert: './path/to/tls/ca.crt'
  }
};
```

### 不使用 TLS (grpc://)

```javascript
const config = {
  orderer: {
    url: 'grpc://localhost:7050'
  },
  peer: {
    url: 'grpc://localhost:7051'
  }
};
```

## 运行示例

```bash
# 运行主程序
node index.js

# 运行特定示例
node -e "require('./examples').example6_queryChaincode()"
```

## 注意事项

1. 确保 Hyperledger Fabric 网络已启动并运行
2. 配置文件中的证书路径必须正确
3. 用户必须已注册并拥有适当的权限
4. 事件监听需要保持连接，适合长时间运行的应用
5. 生产环境建议使用 TLS 连接

## 依赖项

- `fabric-client`: Hyperledger Fabric 客户端 SDK
- `fabric-ca-client`: Fabric CA 客户端
- `winston`: 日志记录库
- `log4js`: 可选的日志记录库

## 许可证

Apache-2.0

## 参考资料

- [Hyperledger Fabric 官方文档](https://hyperledger-fabric.readthedocs.io/)
- [Fabric SDK Node.js 文档](https://hyperledger.github.io/fabric-sdk-node/)
- [Fabric Client API](https://hyperledger.github.io/fabric-sdk-node/release-1.4/Client.html)
