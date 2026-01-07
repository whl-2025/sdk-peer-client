/**
 * 测试管理员连接
 */

const FabricNetworkClient = require('./fabric-network-client');
const fs = require('fs');
const path = require('path');

async function testAdminConnection() {
  console.log('\n========================================');
  console.log('  测试管理员连接');
  console.log('========================================\n');

  try {
    // 加载配置
    console.log('📋 步骤 1: 加载配置文件...');
    const ccpPath = path.resolve(__dirname, 'connection-profile.json');
    const ccp = JSON.parse(fs.readFileSync(ccpPath, 'utf8'));
    ccp.mspId = 'Org1MSP';
    ccp.walletPath = 'wallet';
    ccp.caName = 'ca.org1.example.com';
    console.log('✅ 配置加载成功\n');

    // 创建客户端
    console.log('🔧 步骤 2: 创建 Fabric 客户端...');
    const client = new FabricNetworkClient(ccp);
    console.log('✅ 客户端创建成功\n');

    // 初始化钱包
    console.log('💼 步骤 3: 初始化钱包...');
    await client.initWallet();
    console.log('✅ 钱包初始化成功\n');

    // 检查管理员身份
    console.log('👤 步骤 4: 检查管理员身份...');
    const adminIdentity = await client.wallet.get('admin');
    if (adminIdentity) {
      console.log('✅ 管理员身份存在\n');
      console.log('管理员 MSP ID:', adminIdentity.mspId);
      console.log('管理员证书类型:', adminIdentity.type);
    } else {
      console.log('❌ 管理员身份不存在\n');
      return;
    }

    // 尝试用管理员身份连接网关
    console.log('🌐 步骤 5: 用管理员身份连接网关...');
    try {
      await client.connect('admin');
      console.log('✅ 管理员连接成功！\n');

      // 尝试获取网络
      console.log('📡 步骤 6: 获取网络...');
      try {
        const network = await client.gateway.getNetwork('mychannel');
        console.log('✅ 成功获取 mychannel 网络\n');
      } catch (error) {
        console.log('ℹ️  无法获取 mychannel 网络（可能通道不存在）');
        console.log('错误:', error.message, '\n');
      }

      // 断开连接
      await client.disconnect();
      console.log('✅ 连接已断开\n');

    } catch (error) {
      console.log('❌ 管理员连接失败');
      console.log('错误:', error.message, '\n');
    }

    console.log('========================================');
    console.log('  ✨ 测试完成！');
    console.log('========================================\n');

  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    if (error.stack) {
      console.error('详细错误:', error.stack);
    }
  }
}

// 运行测试
if (require.main === module) {
  testAdminConnection().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = { testAdminConnection };