const Client = require('fabric-client');
const path = require('path');
const fs = require('fs');
const util = require('util');

/**
 * Fabric Client 封装类
 * 提供完整的 Hyperledger Fabric 操作功能
 */
class FabricClient {
  constructor(config) {
    this.config = config;
    this.client = new Client();
    this.channel = null;
    this.peer = null;
    this.orderer = null;
    this.eventhub = null;
    this.tx_id = null;
  }

  /**
   * 初始化客户端
   */
  async initialize() {
    // 设置状态存储
    const stateStore = await Client.newDefaultKeyValueStore({
      path: this.config.keyValueStore
    });
    this.client.setStateStore(stateStore);

    // 设置加密套件
    const cryptoSuite = Client.newCryptoSuite();
    if (this.config.cryptoSuite === 'SW') {
      // 基于软件的 ECDSA
      const cryptoStore = Client.newCryptoKeyStore({
        path: this.config.keyValueStore
      });
      cryptoSuite.setCryptoKeyStore(cryptoStore);
    }
    this.client.setCryptoSuite(cryptoSuite);

    console.log('Fabric client initialized successfully');
  }

  /**
   * 设置 TLS 连接
   */
  _getTLSOptions(certPath) {
    if (!certPath || !fs.existsSync(certPath)) {
      return {};
    }
    const data = fs.readFileSync(certPath);
    return {
      pem: Buffer.from(data).toString(),
      'ssl-target-name-override': 'peer0.org1.example.com'
    };
  }

  /**
   * 1. 创建新通道
   */
  async createChannel(channelName, channelConfigPath) {
    try {
      const envelope = fs.readFileSync(channelConfigPath);
      const channelConfig = this.client.extractChannelConfig(envelope);
      
      const signature = this.client.signChannelConfig(channelConfig);
      
      const request = {
        config: channelConfig,
        signatures: [signature],
        name: channelName,
        orderer: this.orderer,
        txId: this.client.newTransactionID(true)
      };

      const response = await this.client.createChannel(request);
      console.log('Channel created:', response);
      return response;
    } catch (error) {
      console.error('Failed to create channel:', error);
      throw error;
    }
  }

  /**
   * 2. 将通道信息发送给节点用于加入
   */
  async joinChannel(channelName) {
    try {
      this.channel = this.client.getChannel(channelName);
      if (!this.channel) {
        this.channel = this.client.newChannel(channelName);
      }

      // 添加 orderer
      this.orderer = this.client.newOrderer(
        this.config.orderer.url,
        this._getTLSOptions(this.config.orderer.tlsCert)
      );
      this.channel.addOrderer(this.orderer);

      // 添加 peer
      this.peer = this.client.newPeer(
        this.config.peer.url,
        this._getTLSOptions(this.config.peer.tlsCert)
      );
      this.channel.addPeer(this.peer);

      const request = {
        txId: this.client.newTransactionID(true)
      };

      const genesisBlock = await this.channel.getGenesisBlock(request);
      
      const joinRequest = {
        targets: [this.peer],
        block: genesisBlock,
        txId: this.client.newTransactionID(true)
      };

      const response = await this.channel.joinChannel(joinRequest);
      console.log('Peer joined channel:', response);
      return response;
    } catch (error) {
      console.error('Failed to join channel:', error);
      throw error;
    }
  }

  /**
   * 3. 在节点上安装链码
   */
  async installChaincode(chaincodeName, chaincodePath, chaincodeVersion) {
    try {
      const request = {
        targets: [this.peer],
        chaincodePath: chaincodePath,
        chaincodeId: chaincodeName,
        chaincodeVersion: chaincodeVersion,
        chaincodeType: 'golang',
        txId: this.client.newTransactionID(true)
      };

      const response = await this.client.installChaincode(request);
      console.log('Chaincode installed:', response);
      return response;
    } catch (error) {
      console.error('Failed to install chaincode:', error);
      throw error;
    }
  }

  /**
   * 4. 在通道中实例化链码（提议和交易）
   */
  async instantiateChaincode(chaincodeName, chaincodeVersion, functionName, args, policy) {
    try {
      this.tx_id = this.client.newTransactionID(true);

      // 步骤1: 发送实例化提议
      const request = {
        targets: [this.peer],
        chaincodeId: chaincodeName,
        chaincodeVersion: chaincodeVersion,
        fcn: functionName,
        args: args,
        txId: this.tx_id,
        'endorsement-policy': policy
      };

      const proposalResponse = await this.channel.sendInstantiateProposal(request, 60000);
      
      const proposalResponses = proposalResponse[0];
      const proposal = proposalResponse[1];

      // 验证提议响应
      let allGood = true;
      for (let i in proposalResponses) {
        if (proposalResponses[i] instanceof Error) {
          allGood = false;
          console.error('Instantiate proposal error:', proposalResponses[i]);
        } else if (proposalResponses[i].response && 
                   proposalResponses[i].response.status === 200) {
          console.log('Instantiate proposal was good');
        } else {
          allGood = false;
          console.error('Instantiate proposal was bad');
        }
      }

      if (!allGood) {
        throw new Error('Failed to send instantiate proposal');
      }

      // 步骤2: 发送交易到 orderer
      const transactionRequest = {
        proposalResponses: proposalResponses,
        proposal: proposal,
        txId: this.tx_id
      };

      const transactionResponse = await this.channel.sendTransaction(transactionRequest);
      console.log('Chaincode instantiated, transaction response:', transactionResponse);
      return transactionResponse;
    } catch (error) {
      console.error('Failed to instantiate chaincode:', error);
      throw error;
    }
  }

  /**
   * 5. 提交交易（提议和交易）
   */
  async submitTransaction(chaincodeName, functionName, args) {
    try {
      this.tx_id = this.client.newTransactionID();

      // 步骤1: 发送交易提议
      const request = {
        targets: [this.peer],
        chaincodeId: chaincodeName,
        fcn: functionName,
        args: args,
        txId: this.tx_id
      };

      const proposalResponse = await this.channel.sendTransactionProposal(request);
      
      const proposalResponses = proposalResponse[0];
      const proposal = proposalResponse[1];

      // 验证提议响应
      let allGood = true;
      for (let i in proposalResponses) {
        if (proposalResponses[i] instanceof Error) {
          allGood = false;
          console.error('Transaction proposal error:', proposalResponses[i]);
        } else if (proposalResponses[i].response && 
                   proposalResponses[i].response.status === 200) {
          console.log('Transaction proposal was good');
        } else {
          allGood = false;
          console.error('Transaction proposal was bad');
        }
      }

      if (!allGood) {
        throw new Error('Failed to send transaction proposal');
      }

      // 步骤2: 发送交易到 orderer
      const transactionRequest = {
        proposalResponses: proposalResponses,
        proposal: proposal
      };

      const transactionResponse = await this.channel.sendTransaction(transactionRequest);
      console.log('Transaction submitted:', transactionResponse);
      return {
        txId: this.tx_id.getTransactionID(),
        response: transactionResponse
      };
    } catch (error) {
      console.error('Failed to submit transaction:', error);
      throw error;
    }
  }

  /**
   * 6. 查询链码的最新状态
   */
  async queryChaincode(chaincodeName, functionName, args) {
    try {
      const request = {
        targets: [this.peer],
        chaincodeId: chaincodeName,
        fcn: functionName,
        args: args
      };

      const queryResponse = await this.channel.queryByChaincode(request);
      
      console.log('Query result:', queryResponse.toString());
      return queryResponse.toString();
    } catch (error) {
      console.error('Failed to query chaincode:', error);
      throw error;
    }
  }

  /**
   * 7.1 查询通道长度（区块高度）
   */
  async queryChannelHeight() {
    try {
      const blockchainInfo = await this.channel.queryInfo(this.peer);
      console.log('Channel height:', blockchainInfo.height.toString());
      return blockchainInfo.height.toString();
    } catch (error) {
      console.error('Failed to query channel height:', error);
      throw error;
    }
  }

  /**
   * 7.2 通过区块数字查询
   */
  async queryBlockByNumber(blockNumber) {
    try {
      const block = await this.channel.queryBlock(blockNumber, this.peer);
      console.log('Block by number:', JSON.stringify(block, null, 2));
      return block;
    } catch (error) {
      console.error('Failed to query block by number:', error);
      throw error;
    }
  }

  /**
   * 7.3 通过区块 hash 值查询
   */
  async queryBlockByHash(blockHash) {
    try {
      const block = await this.channel.queryBlockByHash(Buffer.from(blockHash, 'hex'), this.peer);
      console.log('Block by hash:', JSON.stringify(block, null, 2));
      return block;
    } catch (error) {
      console.error('Failed to query block by hash:', error);
      throw error;
    }
  }

  /**
   * 7.4 查询节点所在的所有通道
   */
  async queryChannels() {
    try {
      const channelQueryResponse = await this.client.queryChannels(this.peer);
      console.log('Channels:', channelQueryResponse.channels);
      return channelQueryResponse.channels;
    } catch (error) {
      console.error('Failed to query channels:', error);
      throw error;
    }
  }

  /**
   * 7.5 查询节点中安装的所有链码
   */
  async queryInstalledChaincodes() {
    try {
      const chaincodeQueryResponse = await this.client.queryInstalledChaincodes(this.peer, true);
      console.log('Installed chaincodes:', chaincodeQueryResponse.chaincodes);
      return chaincodeQueryResponse.chaincodes;
    } catch (error) {
      console.error('Failed to query installed chaincodes:', error);
      throw error;
    }
  }

  /**
   * 7.6 查询通道中的所有实例化链码
   */
  async queryInstantiatedChaincodes() {
    try {
      const chaincodeQueryResponse = await this.channel.queryInstantiatedChaincodes(this.peer);
      console.log('Instantiated chaincodes:', chaincodeQueryResponse.chaincodes);
      return chaincodeQueryResponse.chaincodes;
    } catch (error) {
      console.error('Failed to query instantiated chaincodes:', error);
      throw error;
    }
  }

  /**
   * 7.7 通过事务 ID 查询
   */
  async queryTransactionById(txId) {
    try {
      const transaction = await this.channel.queryTransaction(txId, this.peer);
      console.log('Transaction by ID:', JSON.stringify(transaction, null, 2));
      return transaction;
    } catch (error) {
      console.error('Failed to query transaction by ID:', error);
      throw error;
    }
  }

  /**
   * 7.8 查询通道的配置数据
   */
  async queryChannelConfig() {
    try {
      const configEnvelope = await this.channel.getChannelConfig(this.peer);
      console.log('Channel config:', JSON.stringify(configEnvelope, null, 2));
      return configEnvelope;
    } catch (error) {
      console.error('Failed to query channel config:', error);
      throw error;
    }
  }

  /**
   * 8.1 连接节点的事件流
   */
  connectEventHub() {
    try {
      this.eventhub = this.channel.newChannelEventHub(this.peer);
      this.eventhub.connect();
      console.log('Connected to event hub');
      return this.eventhub;
    } catch (error) {
      console.error('Failed to connect to event hub:', error);
      throw error;
    }
  }

  /**
   * 8.2 监听区块事件
   */
  listenBlockEvents(onEvent, onError) {
    try {
      if (!this.eventhub) {
        this.connectEventHub();
      }

      const blockRegistration = this.eventhub.registerBlockEvent(
        (block) => {
          console.log('Block event received:', block.number);
          if (onEvent) onEvent(block);
        },
        (error) => {
          console.error('Block event error:', error);
          if (onError) onError(error);
        }
      );

      console.log('Listening for block events');
      return blockRegistration;
    } catch (error) {
      console.error('Failed to listen for block events:', error);
      throw error;
    }
  }

  /**
   * 8.3 监听交易事件并确定交易是否成功提交
   */
  listenTransactionEvent(txId, timeout = 30000) {
    return new Promise((resolve, reject) => {
      try {
        if (!this.eventhub) {
          this.connectEventHub();
        }

        const handle = setTimeout(() => {
          this.eventhub.unregisterTxEvent(txId);
          reject(new Error('Transaction timeout'));
        }, timeout);

        this.eventhub.registerTxEvent(
          txId,
          (tx, code, blockNum) => {
            clearTimeout(handle);
            this.eventhub.unregisterTxEvent(txId);
            
            if (code !== 'VALID') {
              console.log('Transaction marked invalid:', code);
              reject(new Error(`Transaction invalid: ${code}`));
            } else {
              console.log('Transaction committed successfully in block:', blockNum);
              resolve({ txId, code, blockNum });
            }
          },
          (error) => {
            clearTimeout(handle);
            console.error('Transaction event error:', error);
            reject(error);
          }
        );

        console.log('Listening for transaction event:', txId);
      } catch (error) {
        console.error('Failed to listen for transaction event:', error);
        reject(error);
      }
    });
  }

  /**
   * 8.4 监听链码产生的自定义事件
   */
  listenChaincodeEvent(chaincodeName, eventName, onEvent, onError) {
    try {
      if (!this.eventhub) {
        this.connectEventHub();
      }

      const ccEventRegistration = this.eventhub.registerChaincodeEvent(
        chaincodeName,
        eventName,
        (event, blockNum, txId, status) => {
          console.log('Chaincode event received:', event.event_name);
          if (onEvent) onEvent(event, blockNum, txId, status);
        },
        (error) => {
          console.error('Chaincode event error:', error);
          if (onError) onError(error);
        }
      );

      console.log('Listening for chaincode events:', chaincodeName, eventName);
      return ccEventRegistration;
    } catch (error) {
      console.error('Failed to listen for chaincode events:', error);
      throw error;
    }
  }

  /**
   * 断开事件监听
   */
  disconnectEventHub() {
    if (this.eventhub) {
      this.eventhub.disconnect();
      console.log('Disconnected from event hub');
    }
  }

  /**
   * 获取用户上下文（序列化用户对象及其签名功能）
   */
  async getUserContext(username, checkPersistence = true) {
    try {
      const user = await this.client.getUserContext(username, checkPersistence);
      if (user && user.isEnrolled()) {
        console.log('User context loaded:', username);
        return user;
      }
      return null;
    } catch (error) {
      console.error('Failed to get user context:', error);
      throw error;
    }
  }

  /**
   * 设置用户上下文
   */
  async setUserContext(user, skipPersistence = false) {
    try {
      await this.client.setUserContext(user, skipPersistence);
      console.log('User context set');
    } catch (error) {
      console.error('Failed to set user context:', error);
      throw error;
    }
  }
}

module.exports = FabricClient;
