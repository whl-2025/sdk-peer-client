const FabricNetworkClient = require('./fabric-network-client');
const fs = require('fs');
const path = require('path');

async function main() {
    console.log('\n=== Fabric Network Client 示例 ===\n');
    
    try {
        // 1. 读取连接配置文件
        const connectionProfilePath = path.join(__dirname, 'connection-profile.json');
        const connectionProfile = JSON.parse(fs.readFileSync(connectionProfilePath, 'utf8'));
        
        // 2. 创建客户端实例
        const client = new FabricNetworkClient(connectionProfile);
        
        // 3. 初始化钱包
        console.log('初始化钱包...');
        await client.initWallet();
        
        // 4. 登记管理员
        console.log('登记管理员...');
        await client.enrollAdmin('admin', 'adminpw');
        
        // 5. 尝试登记用户，如果失败就用admin
        console.log('尝试登记用户...');
        const userId = 'user1';
        try {
            await client.enrollUser(userId, 'user1pw');
            console.log(`用户 ${userId} 登记成功`);
        } catch (error) {
            console.log(`用户 ${userId} 登记失败: ${error.message}`);
            console.log('将使用admin身份连接...');
        }
        
        // 6. 连接到网关 - 先用admin身份
        console.log('连接到网关（使用admin身份）...');
        await client.connect('admin');  // 使用admin身份连接
        
        // 7. 获取合约
        console.log('获取合约...');
        await client.getContract('mychannel', 'basic');
        
        // 8. 测试网络连接
        console.log('测试网络连接...');
        try {
            const channelInfo = await client.queryChannelInfo();
            console.log(`通道信息:`, channelInfo);
        } catch (error) {
            console.log('无法获取通道信息，可能链码未部署');
        }
        
        // 9. 检查链码是否已部署
        console.log('检查链码状态...');
        try {
            // 尝试一个简单的查询
            const result = await client.evaluateTransaction('GetAllAssets');
            console.log(`链码查询成功，现有资产: ${result}`);
        } catch (error) {
            if (error.message.includes('CHAINCODE_NAME_NOT_FOUND') || 
                error.message.includes('chaincode')) {
                console.log('❌ 链码未部署！');
                console.log('请先部署链码：');
                console.log('1. cd /mnt/e/fabric-samples/test-network');
                console.log('2. ./network.sh deployCC -ccn basic -ccp ../chaincode/asset-transfer-basic/go -ccl go');
                console.log('3. 等待部署完成后重新运行此程序');
                await client.disconnect();
                return;
            }
            console.log(`链码查询错误: ${error.message}`);
        }
        
        // 10. 执行测试交易（如果链码已部署）
        console.log('\n执行测试交易...');
        try {
            // 创建资产
            const assetId = 'asset' + Date.now();
            console.log(`创建资产: ${assetId}`);
            await client.submitTransaction('CreateAsset', assetId, 'blue', '20', 'Tom', '1000');
            console.log('✅ 资产创建成功');
            
            // 查询资产
            console.log('查询资产...');
            const asset = await client.evaluateTransaction('ReadAsset', assetId);
            console.log(`✅ 资产详情: ${asset}`);
            
            // 查询所有资产
            console.log('查询所有资产...');
            const allAssets = await client.evaluateTransaction('GetAllAssets');
            console.log(`✅ 所有资产: ${allAssets}`);
            
        } catch (error) {
            console.log(`❌ 交易执行失败: ${error.message}`);
        }
        
        // 11. 断开连接
        await client.disconnect();
        
        console.log('\n=== 执行完成 ===\n');
        
    } catch (error) {
        console.error(`❌ 执行失败: ${error.message}`);
        console.error('详细错误:', error.stack);
        process.exit(1);
    }
}

// 运行主函数
main();