/**
 * 快速开始示例
 * 演示如何使用 fabric-network 2.x 进行基本操作
 */

const FabricNetworkClient = require('./fabric-network-client');
const fs = require('fs');
const path = require('path');

async function quickStart() {
  console.log('\n========================================');
  console.log('  Fabric Network Client 快速开始');
  console.log('========================================\n');

  try {
    // 1. 加载配置
    console.log('📋 步骤 1: 加载配置文件...');
    const ccpPath = path.resolve(__dirname, 'connection-profile.json');
    
    if (!fs.existsSync(ccpPath)) {
      console.error('❌ 错误: connection-profile.json 文件不存在');
      console.log('\n请先配置 connection-profile.json 文件，包含：');
      console.log('  - Peer 节点地址和 TLS 证书');
      console.log('  - Orderer 节点地址和 TLS 证书');
      console.log('  - CA 服务器地址和证书');
      console.log('  - 组织和通道配置');
      return;
    }

    const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));
    ccp.mspId = 'Org1MSP';
    ccp.walletPath = 'wallet';
    ccp.caName = 'ca.org1.example.com';
    console.log('✅ 配置加载成功\n');

    // 2. 创建客户端
    console.log('🔧 步骤 2: 创建 Fabric 客户端...');
    const client = new FabricNetworkClient(ccp);
    console.log('✅ 客户端创建成功\n');

    // 3. 初始化钱包
    console.log('💼 步骤 3: 初始化钱包...');
    await client.initWallet();
    console.log('✅ 钱包初始化成功\n');

    // 4. 登记管理员（首次运行）
    console.log('👤 步骤 4: 登记管理员用户...');
    try {
      await client.enrollAdmin('admin', 'adminpw');
      console.log('✅ 管理员登记成功\n');
    } catch (error) {
      console.log('ℹ️  管理员已存在，跳过登记\n');
    }

    // 5. 注册普通用户（首次运行）
    console.log('👥 步骤 5: 注册普通用户...');
    try {
      await client.registerUser('user1', 'admin');
      console.log('✅ 用户注册成功\n');
    } catch (error) {
      console.log('ℹ️  用户已存在，跳过注册\n');
    }

    // 6. 连接到网关
    console.log('🌐 步骤 6: 连接到 Fabric 网关...');
    await client.connect('user1');
    console.log('✅ 网关连接成功\n');

    // 7. 获取合约
    console.log('📜 步骤 7: 获取智能合约...');
    const channelName = 'mychannel';
    const chaincodeName = 'mycc';
    await client.getContract(channelName, chaincodeName);
    console.log(`✅ 获取合约成功: ${chaincodeName} @ ${channelName}\n`);

    console.log('========================================');
    console.log('  ✨ 快速开始完成！');
    console.log('========================================\n');

    console.log('📝 接下来你可以：\n');
    console.log('1. 提交交易:');
    console.log('   const result = await client.submitTransaction("invoke", "a", "b", "10");\n');
    
    console.log('2. 查询数据:');
    console.log('   const result = await client.evaluateTransaction("query", "a");\n');
    
    console.log('3. 查询通道信息:');
    console.log('   const info = await client.queryChannelInfo();\n');
    
    console.log('4. 监听事件:');
    console.log('   await client.listenForBlockEvents((event) => {');
    console.log('     console.log("收到区块:", event.blockNumber);');
    console.log('   });\n');

    console.log('📚 更多示例请查看:');
    console.log('   - examples.js (fabric-client 1.4 示例)');
    console.log('   - index-network.js (fabric-network 2.x 示例)\n');

    // 断开连接
    await client.disconnect();

  } catch (error) {
    console.error('\n❌ 错误:', error.message);
    console.error('\n💡 提示:');
    console.error('   1. 确保 Hyperledger Fabric 网络正在运行');
    console.error('   2. 检查 connection-profile.json 配置是否正确');
    console.error('   3. 确认网络地址和端口可访问');
    console.error('   4. 验证 TLS 证书路径是否正确\n');
    
    if (error.stack) {
      console.error('详细错误信息:');
      console.error(error.stack);
    }
  }
}

// 运行快速开始
if (require.main === module) {
  quickStart().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = { quickStart };
