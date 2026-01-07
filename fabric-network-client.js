const { Gateway, Wallets } = require('fabric-network');
const FabricCAServices = require('fabric-ca-client');
const fs = require('fs');
const path = require('path');

/**
 * Fabric Network 客户端封装类（使用 fabric-network 2.x）
 * 避免 grpc 编译问题，使用纯 JavaScript 的 @grpc/grpc-js
 */
class FabricNetworkClient {
  constructor(config) {
    this.config = config;
    this.gateway = null;
    this.network = null;
    this.contract = null;
    this.wallet = null;
  }

  /**
   * 初始化钱包
   */
  async initWallet() {
    const walletPath = path.join(process.cwd(), this.config.walletPath || 'wallet');
    this.wallet = await Wallets.newFileSystemWallet(walletPath);
    console.log(`Wallet initialized at: ${walletPath}`);
    return this.wallet;
  }

  /**
   * 注册和登记用户
   */
  async enrollAdmin(adminUserId, adminUserPasswd) {
    try {
      // 检查管理员是否已经登记
      const identity = await this.wallet.get(adminUserId);
      if (identity) {
        console.log('Admin already enrolled');
        return;
      }

      // 创建 CA 客户端
      const caInfo = this.config.certificateAuthorities[this.config.caName];
      const caTLSCACerts = caInfo.tlsCACerts.pem;
      const ca = new FabricCAServices(caInfo.url, { 
        trustedRoots: caTLSCACerts, 
        verify: false 
      }, caInfo.caName);

      // 登记管理员
      const enrollment = await ca.enroll({ 
        enrollmentID: adminUserId, 
        enrollmentSecret: adminUserPasswd 
      });

      const x509Identity = {
        credentials: {
          certificate: enrollment.certificate,
          privateKey: enrollment.key.toBytes(),
        },
        mspId: this.config.mspId,
        type: 'X.509',
      };

      await this.wallet.put(adminUserId, x509Identity);
      console.log('Successfully enrolled admin user and imported it into the wallet');
    } catch (error) {
      console.error('Failed to enroll admin user:', error);
      throw error;
    }
  }

  /**
   * 注册普通用户
   */
  async registerUser(userId, adminUserId) {
    try {
      // 检查用户是否已经注册
      const userIdentity = await this.wallet.get(userId);
      if (userIdentity) {
        console.log(`User ${userId} already registered`);
        return;
      }

      // 检查管理员是否存在
      const adminIdentity = await this.wallet.get(adminUserId);
      if (!adminIdentity) {
        throw new Error('Admin user not found in wallet');
      }

      // 连接到网关
      const gateway = new Gateway();
      await gateway.connect(this.config, {
        wallet: this.wallet,
        identity: adminUserId,
        discovery: { enabled: true, asLocalhost: true }
      });

      // 获取 CA 客户端
      const ca = gateway.getClient().getCertificateAuthority();
      const adminUser = gateway.getCurrentIdentity();

      // 注册用户
      const secret = await ca.register({
        affiliation: this.config.affiliation || 'org1.department1',
        enrollmentID: userId,
        role: 'client'
      }, adminUser);

      // 登记用户
      const enrollment = await ca.enroll({
        enrollmentID: userId,
        enrollmentSecret: secret
      });

      const x509Identity = {
        credentials: {
          certificate: enrollment.certificate,
          privateKey: enrollment.key.toBytes(),
        },
        mspId: this.config.mspId,
        type: 'X.509',
      };

      await this.wallet.put(userId, x509Identity);
      console.log(`Successfully registered and enrolled user ${userId}`);

      await gateway.disconnect();
    } catch (error) {
      console.error('Failed to register user:', error);
      throw error;
    }
  }

  /**
   * 连接到网关
   */
  async connect(userId) {
    try {
      if (!this.wallet) {
        await this.initWallet();
      }

      this.gateway = new Gateway();
      await this.gateway.connect(this.config, {
        wallet: this.wallet,
        identity: userId,
        discovery: { enabled: true, asLocalhost: true }
      });

      console.log('Connected to gateway');
    } catch (error) {
      console.error('Failed to connect to gateway:', error);
      throw error;
    }
  }

  /**
   * 获取网络和合约
   */
  async getContract(channelName, chaincodeName) {
    try {
      this.network = await this.gateway.getNetwork(channelName);
      this.contract = this.network.getContract(chaincodeName);
      console.log(`Got contract: ${chaincodeName} on channel: ${channelName}`);
      return this.contract;
    } catch (error) {
      console.error('Failed to get contract:', error);
      throw error;
    }
  }

  /**
   * 提交交易
   */
  async submitTransaction(functionName, ...args) {
    try {
      const result = await this.contract.submitTransaction(functionName, ...args);
      console.log('Transaction submitted successfully');
      return result.toString();
    } catch (error) {
      console.error('Failed to submit transaction:', error);
      throw error;
    }
  }

  /**
   * 评估交易（查询）
   */
  async evaluateTransaction(functionName, ...args) {
    try {
      const result = await this.contract.evaluateTransaction(functionName, ...args);
      console.log('Transaction evaluated successfully');
      return result.toString();
    } catch (error) {
      console.error('Failed to evaluate transaction:', error);
      throw error;
    }
  }

  /**
   * 监听合约事件
   */
  async listenForEvents(eventName, callback) {
    try {
      const listener = async (event) => {
        if (event.eventName === eventName) {
          console.log(`Event received: ${eventName}`);
          callback(event);
        }
      };

      await this.contract.addContractListener(listener);
      console.log(`Listening for event: ${eventName}`);
      
      return listener;
    } catch (error) {
      console.error('Failed to listen for events:', error);
      throw error;
    }
  }

  /**
   * 监听区块事件
   */
  async listenForBlockEvents(callback, options = {}) {
    try {
      const listener = async (event) => {
        console.log(`Block event received: ${event.blockNumber}`);
        callback(event);
      };

      await this.network.addBlockListener(listener, options);
      console.log('Listening for block events');
      
      return listener;
    } catch (error) {
      console.error('Failed to listen for block events:', error);
      throw error;
    }
  }

  /**
   * 查询通道信息
   */
  async queryChannelInfo() {
    try {
      const channel = this.network.getChannel();
      const queryResults = await channel.queryInfo();
      
      return {
        height: queryResults.height.toString(),
        currentBlockHash: queryResults.currentBlockHash.toString('hex'),
        previousBlockHash: queryResults.previousBlockHash.toString('hex')
      };
    } catch (error) {
      console.error('Failed to query channel info:', error);
      throw error;
    }
  }

  /**
   * 查询区块
   */
  async queryBlock(blockNumber) {
    try {
      const channel = this.network.getChannel();
      const block = await channel.queryBlock(blockNumber);
      return block;
    } catch (error) {
      console.error('Failed to query block:', error);
      throw error;
    }
  }

  /**
   * 通过交易 ID 查询
   */
  async queryTransaction(txId) {
    try {
      const channel = this.network.getChannel();
      const transaction = await channel.queryTransaction(txId);
      return transaction;
    } catch (error) {
      console.error('Failed to query transaction:', error);
      throw error;
    }
  }

  /**
   * 查询已安装的链码
   */
  async queryInstalledChaincodes(peerName) {
    try {
      const client = this.gateway.getClient();
      const peer = client.getPeer(peerName);
      const response = await client.queryInstalledChaincodes(peer);
      return response.chaincodes;
    } catch (error) {
      console.error('Failed to query installed chaincodes:', error);
      throw error;
    }
  }

  /**
   * 查询已实例化的链码
   */
  async queryInstantiatedChaincodes() {
    try {
      const channel = this.network.getChannel();
      const response = await channel.queryInstantiatedChaincodes();
      return response.chaincodes;
    } catch (error) {
      console.error('Failed to query instantiated chaincodes:', error);
      throw error;
    }
  }

  /**
   * 断开连接
   */
  async disconnect() {
    if (this.gateway) {
      await this.gateway.disconnect();
      console.log('Disconnected from gateway');
    }
  }
}

module.exports = FabricNetworkClient;
