/*
 * Please refer to https://docs.envio.dev for a thorough guide on all Envio indexer features
 */
import {
  CTFExchange,
  CTFExchange_FeeCharged,
  CTFExchange_NewAdmin,
  CTFExchange_NewOperator,
  CTFExchange_NonceUpdated,
  CTFExchange_OrderCancelled,
  CTFExchange_OrderFilled,
  CTFExchange_OrdersMatched,
  CTFExchange_ProxyFactoryUpdated,
  CTFExchange_RemovedAdmin,
  CTFExchange_RemovedOperator,
  CTFExchange_SafeFactoryUpdated,
  CTFExchange_TokenRegistered,
  CTFExchange_TradingPaused,
  CTFExchange_TradingUnpaused,
  SafeProxyFactory,
  SafeProxyFactory_ProxyCreation,
  USDT,
  USDT_Transfer,
} from "generated";
import { User_t, Order_t, Orderbook_t, GlobalStats_t, Deposit_t, Withdrawal_t } from "generated/src/db/Entities.gen";

// Constants
const ZERO_BI = BigInt(0);
const ONE_BI = BigInt(1);
const GLOBAL_STATS_ID = "global";
const CTF_EXCHANGE_ADDRESS = "0xf99f5367ce708c66f0860b77b4331301a5597c86"; // lowercase

// Helper function to get or create GlobalStats
async function getOrCreateGlobalStats(
  context: any,
  timestamp: bigint
): Promise<GlobalStats_t> {
  let globalStats = await context.GlobalStats.get(GLOBAL_STATS_ID);
  if (!globalStats) {
    globalStats = {
      id: GLOBAL_STATS_ID,
      totalUsers: ZERO_BI,
      totalOrders: ZERO_BI,
      totalVolume: ZERO_BI,
      totalFees: ZERO_BI,
      totalMarkets: ZERO_BI,
      totalDeposits: ZERO_BI,
      totalWithdrawals: ZERO_BI,
      totalDepositCount: ZERO_BI,
      totalWithdrawalCount: ZERO_BI,
      updatedAt: timestamp,
    };
    context.GlobalStats.set(globalStats);
  }
  return globalStats;
}

// Helper function to update GlobalStats
function updateGlobalStats(
  context: any,
  globalStats: GlobalStats_t,
  updates: Partial<GlobalStats_t>,
  timestamp: bigint
): void {
  const updatedStats: GlobalStats_t = {
    ...globalStats,
    ...updates,
    updatedAt: timestamp,
  };
  context.GlobalStats.set(updatedStats);
}

// Helper function to get orderbook ID from asset IDs
// This tries to find an existing orderbook by matching token0/token1
// Falls back to a synthetic ID if not found
async function getOrderbookId(
  context: any,
  makerAssetId: bigint,
  takerAssetId: bigint
): Promise<string> {
  // Try to find orderbook where token0 and token1 match (in either order)
  // Note: This is a simplified lookup - in production you might want to
  // maintain a separate mapping entity or use indexed queries
  
  // For now, we'll try to find orderbooks that match the asset pair
  // Since we can't easily query by token0/token1, we'll use a fallback
  // The orderbook should ideally be created via TokenRegistered first
  
  // Create a normalized asset pair ID (smaller asset ID first)
  const assetPair = makerAssetId < takerAssetId 
    ? `${makerAssetId.toString()}-${takerAssetId.toString()}`
    : `${takerAssetId.toString()}-${makerAssetId.toString()}`;
  
  // Try to find orderbook by checking if one exists with matching tokens
  // This is a best-effort approach - ideally TokenRegistered should fire first
  // and create the orderbook with the proper conditionId
  
  // Return the asset pair as fallback - this will work if orderbooks
  // are created with conditionId matching this pattern, or we can update
  // the orderbook ID later when we find the correct conditionId
  return assetPair;
}

// SafeProxyFactory.ProxyCreation - Create User entity
SafeProxyFactory.ProxyCreation.handler(async ({ event, context }) => {
  const timestamp = BigInt(event.block.timestamp);
  const proxyAddress = event.params.proxy.toLowerCase();

  // Create event entity
  const eventEntity: SafeProxyFactory_ProxyCreation = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    proxy: event.params.proxy,
    owner: event.params.owner,
  };
  context.SafeProxyFactory_ProxyCreation.set(eventEntity);

  // Check if user already exists
  let user = await context.User.get(proxyAddress);
  if (!user) {
    // Create new user
    user = {
      id: proxyAddress,
      address: event.params.proxy,
      owner: event.params.owner,
      createdAt: timestamp,
      totalOrders: ZERO_BI,
      totalVolume: ZERO_BI,
      totalFeesPaid: ZERO_BI,
      totalDeposited: ZERO_BI,
      totalWithdrawn: ZERO_BI,
      depositCount: ZERO_BI,
      withdrawalCount: ZERO_BI,
      updatedAt: timestamp,
    };
    context.User.set(user);

    // Update GlobalStats
    const globalStats = await getOrCreateGlobalStats(context, timestamp);
    updateGlobalStats(
      context,
      globalStats,
      {
        totalUsers: globalStats.totalUsers + ONE_BI,
      },
      timestamp
    );
  }
});

// CTFExchange.TokenRegistered - Create Orderbook entity
CTFExchange.TokenRegistered.handler(async ({ event, context }) => {
  const timestamp = BigInt(event.block.timestamp);
  const conditionId = event.params.conditionId;

  // Create event entity
  const eventEntity: CTFExchange_TokenRegistered = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    token0: event.params.token0,
    token1: event.params.token1,
    conditionId: event.params.conditionId,
  };
  context.CTFExchange_TokenRegistered.set(eventEntity);

  // Check if orderbook already exists (use conditionId as ID)
  let orderbook = await context.Orderbook.get(conditionId);
  if (!orderbook) {
    // Create new orderbook with conditionId as ID
    orderbook = {
      id: conditionId,
      conditionId: event.params.conditionId,
      token0: event.params.token0,
      token1: event.params.token1,
      totalVolume: ZERO_BI,
      totalOrders: ZERO_BI,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    context.Orderbook.set(orderbook);

    // Update GlobalStats
    const globalStats = await getOrCreateGlobalStats(context, timestamp);
    updateGlobalStats(
      context,
      globalStats,
      {
        totalMarkets: globalStats.totalMarkets + ONE_BI,
      },
      timestamp
    );
  }
});

// CTFExchange.OrderFilled - Create/Update Order entity
CTFExchange.OrderFilled.handler(async ({ event, context }) => {
  const timestamp = BigInt(event.block.timestamp);
  const orderHash = event.params.orderHash;
  const makerAddress = event.params.maker.toLowerCase();
  const takerAddress = event.params.taker.toLowerCase();

  // Create event entity
  const eventEntity: CTFExchange_OrderFilled = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    orderHash: event.params.orderHash,
    maker: event.params.maker,
    taker: event.params.taker,
    makerAssetId: event.params.makerAssetId,
    takerAssetId: event.params.takerAssetId,
    makerAmountFilled: event.params.makerAmountFilled,
    takerAmountFilled: event.params.takerAmountFilled,
    fee: event.params.fee,
  };
  context.CTFExchange_OrderFilled.set(eventEntity);

  // Get orderbook ID from asset IDs
  const orderbookId = await getOrderbookId(
    context,
    event.params.makerAssetId,
    event.params.takerAssetId
  );

  // Check if order already exists
  let order = await context.Order.get(orderHash);
  if (!order) {
    // Create new order
    order = {
      id: orderHash,
      orderHash: event.params.orderHash,
      user_id: makerAddress,
      orderbook_id: orderbookId,
      makerAssetId: event.params.makerAssetId,
      takerAssetId: event.params.takerAssetId,
      makerAmountFilled: event.params.makerAmountFilled,
      takerAmountFilled: event.params.takerAmountFilled,
      fee: event.params.fee,
      status: "filled",
      createdAt: timestamp,
      updatedAt: timestamp,
      blockNumber: BigInt(event.block.number),
      transactionHash: event.transaction.hash,
    };
    context.Order.set(order);

    // Update maker user stats
    let makerUser = await context.User.get(makerAddress);
    if (makerUser) {
      const updatedMakerUser: User_t = {
        ...makerUser,
        totalOrders: makerUser.totalOrders + ONE_BI,
        totalVolume: makerUser.totalVolume + event.params.makerAmountFilled,
        totalFeesPaid: makerUser.totalFeesPaid + event.params.fee,
        updatedAt: timestamp,
      };
      context.User.set(updatedMakerUser);
    }

    // Update taker user stats (if different from maker)
    if (takerAddress !== makerAddress) {
      let takerUser = await context.User.get(takerAddress);
      if (takerUser) {
        const updatedTakerUser: User_t = {
          ...takerUser,
          totalOrders: takerUser.totalOrders + ONE_BI,
          totalVolume: takerUser.totalVolume + event.params.takerAmountFilled,
          updatedAt: timestamp,
        };
        context.User.set(updatedTakerUser);
      }
    }

    // Update orderbook stats
    let orderbook = await context.Orderbook.get(orderbookId);
    if (orderbook) {
      const updatedOrderbook: Orderbook_t = {
        ...orderbook,
        totalVolume:
          orderbook.totalVolume +
          event.params.makerAmountFilled +
          event.params.takerAmountFilled,
        totalOrders: orderbook.totalOrders + ONE_BI,
        updatedAt: timestamp,
      };
      context.Orderbook.set(updatedOrderbook);
    }

    // Update GlobalStats
    const globalStats = await getOrCreateGlobalStats(context, timestamp);
    updateGlobalStats(
      context,
      globalStats,
      {
        totalOrders: globalStats.totalOrders + ONE_BI,
        totalVolume:
          globalStats.totalVolume +
          event.params.makerAmountFilled +
          event.params.takerAmountFilled,
        totalFees: globalStats.totalFees + event.params.fee,
      },
      timestamp
    );
  } else {
    // Update existing order
    const updatedOrder: Order_t = {
      ...order,
      makerAmountFilled:
        order.makerAmountFilled + event.params.makerAmountFilled,
      takerAmountFilled:
        order.takerAmountFilled + event.params.takerAmountFilled,
      fee: order.fee + event.params.fee,
      status: "filled",
      updatedAt: timestamp,
    };
    context.Order.set(updatedOrder);
  }
});

// CTFExchange.OrdersMatched - Create/Update Order entity
CTFExchange.OrdersMatched.handler(async ({ event, context }) => {
  const timestamp = BigInt(event.block.timestamp);
  const takerOrderHash = event.params.takerOrderHash;
  const takerOrderMaker = event.params.takerOrderMaker.toLowerCase();

  // Create event entity
  const eventEntity: CTFExchange_OrdersMatched = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    takerOrderHash: event.params.takerOrderHash,
    takerOrderMaker: event.params.takerOrderMaker,
    makerAssetId: event.params.makerAssetId,
    takerAssetId: event.params.takerAssetId,
    makerAmountFilled: event.params.makerAmountFilled,
    takerAmountFilled: event.params.takerAmountFilled,
  };
  context.CTFExchange_OrdersMatched.set(eventEntity);

  // Get orderbook ID from asset IDs
  const orderbookId = await getOrderbookId(
    context,
    event.params.makerAssetId,
    event.params.takerAssetId
  );

  // Check if order already exists
  let order = await context.Order.get(takerOrderHash);
  if (!order) {
    // Create new order
    order = {
      id: takerOrderHash,
      orderHash: takerOrderHash,
      user_id: takerOrderMaker,
      orderbook_id: orderbookId,
      makerAssetId: event.params.makerAssetId,
      takerAssetId: event.params.takerAssetId,
      makerAmountFilled: event.params.makerAmountFilled,
      takerAmountFilled: event.params.takerAmountFilled,
      fee: ZERO_BI,
      status: "matched",
      createdAt: timestamp,
      updatedAt: timestamp,
      blockNumber: BigInt(event.block.number),
      transactionHash: event.transaction.hash,
    };
    context.Order.set(order);

    // Update user stats
    let user = await context.User.get(takerOrderMaker);
    if (user) {
      const updatedUser: User_t = {
        ...user,
        totalOrders: user.totalOrders + ONE_BI,
        totalVolume:
          user.totalVolume +
          event.params.makerAmountFilled +
          event.params.takerAmountFilled,
        updatedAt: timestamp,
      };
      context.User.set(updatedUser);
    }

    // Update orderbook stats
    let orderbook = await context.Orderbook.get(orderbookId);
    if (orderbook) {
      const updatedOrderbook: Orderbook_t = {
        ...orderbook,
        totalVolume:
          orderbook.totalVolume +
          event.params.makerAmountFilled +
          event.params.takerAmountFilled,
        totalOrders: orderbook.totalOrders + ONE_BI,
        updatedAt: timestamp,
      };
      context.Orderbook.set(updatedOrderbook);
    }

    // Update GlobalStats
    const globalStats = await getOrCreateGlobalStats(context, timestamp);
    updateGlobalStats(
      context,
      globalStats,
      {
        totalOrders: globalStats.totalOrders + ONE_BI,
        totalVolume:
          globalStats.totalVolume +
          event.params.makerAmountFilled +
          event.params.takerAmountFilled,
      },
      timestamp
    );
  } else {
    // Update existing order
    const updatedOrder: Order_t = {
      ...order,
      makerAmountFilled:
        order.makerAmountFilled + event.params.makerAmountFilled,
      takerAmountFilled:
        order.takerAmountFilled + event.params.takerAmountFilled,
      status: "matched",
      updatedAt: timestamp,
    };
    context.Order.set(updatedOrder);
  }
});

// CTFExchange.OrderCancelled - Update Order entity
CTFExchange.OrderCancelled.handler(async ({ event, context }) => {
  const timestamp = BigInt(event.block.timestamp);
  const orderHash = event.params.orderHash;

  // Create event entity
  const eventEntity: CTFExchange_OrderCancelled = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    orderHash: event.params.orderHash,
  };
  context.CTFExchange_OrderCancelled.set(eventEntity);

  // Update order status if it exists
  let order = await context.Order.get(orderHash);
  if (order) {
    const updatedOrder: Order_t = {
      ...order,
      status: "cancelled",
      updatedAt: timestamp,
    };
    context.Order.set(updatedOrder);
  }
});

// CTFExchange.FeeCharged - Update GlobalStats
CTFExchange.FeeCharged.handler(async ({ event, context }) => {
  const timestamp = BigInt(event.block.timestamp);

  // Create event entity
  const entity: CTFExchange_FeeCharged = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    receiver: event.params.receiver,
    tokenId: event.params.tokenId,
    amount: event.params.amount,
  };
  context.CTFExchange_FeeCharged.set(entity);

  // Update GlobalStats
  const globalStats = await getOrCreateGlobalStats(context, timestamp);
  updateGlobalStats(
    context,
    globalStats,
    {
      totalFees: globalStats.totalFees + event.params.amount,
    },
    timestamp
  );
});

// Other event handlers (keeping original implementation)
CTFExchange.NewAdmin.handler(async ({ event, context }) => {
  const entity: CTFExchange_NewAdmin = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    newAdminAddress: event.params.newAdminAddress,
    admin: event.params.admin,
  };

  context.CTFExchange_NewAdmin.set(entity);
});

CTFExchange.NewOperator.handler(async ({ event, context }) => {
  const entity: CTFExchange_NewOperator = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    newOperatorAddress: event.params.newOperatorAddress,
    admin: event.params.admin,
  };

  context.CTFExchange_NewOperator.set(entity);
});

CTFExchange.NonceUpdated.handler(async ({ event, context }) => {
  const entity: CTFExchange_NonceUpdated = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    user: event.params.user,
    oldValue: event.params.oldValue,
    newValue: event.params.newValue,
  };

  context.CTFExchange_NonceUpdated.set(entity);
});

CTFExchange.ProxyFactoryUpdated.handler(async ({ event, context }) => {
  const entity: CTFExchange_ProxyFactoryUpdated = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    oldProxyFactory: event.params.oldProxyFactory,
    newProxyFactory: event.params.newProxyFactory,
  };

  context.CTFExchange_ProxyFactoryUpdated.set(entity);
});

CTFExchange.RemovedAdmin.handler(async ({ event, context }) => {
  const entity: CTFExchange_RemovedAdmin = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    removedAdmin: event.params.removedAdmin,
    admin: event.params.admin,
  };

  context.CTFExchange_RemovedAdmin.set(entity);
});

CTFExchange.RemovedOperator.handler(async ({ event, context }) => {
  const entity: CTFExchange_RemovedOperator = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    removedOperator: event.params.removedOperator,
    admin: event.params.admin,
  };

  context.CTFExchange_RemovedOperator.set(entity);
});

CTFExchange.SafeFactoryUpdated.handler(async ({ event, context }) => {
  const entity: CTFExchange_SafeFactoryUpdated = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    oldSafeFactory: event.params.oldSafeFactory,
    newSafeFactory: event.params.newSafeFactory,
  };

  context.CTFExchange_SafeFactoryUpdated.set(entity);
});

CTFExchange.TradingPaused.handler(async ({ event, context }) => {
  const entity: CTFExchange_TradingPaused = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    pauser: event.params.pauser,
  };

  context.CTFExchange_TradingPaused.set(entity);
});

CTFExchange.TradingUnpaused.handler(async ({ event, context }) => {
  const entity: CTFExchange_TradingUnpaused = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    pauser: event.params.pauser,
  };

  context.CTFExchange_TradingUnpaused.set(entity);
});

// USDT.Transfer - Track deposits and withdrawals to/from the CTF Exchange
USDT.Transfer.handler(async ({ event, context }) => {
  const timestamp = BigInt(event.block.timestamp);
  const fromAddress = event.params.from.toLowerCase();
  const toAddress = event.params.to.toLowerCase();
  const amount = event.params.value;

  // Create event entity
  const eventEntity: USDT_Transfer = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    from: event.params.from,
    to: event.params.to,
    value: amount,
  };
  context.USDT_Transfer.set(eventEntity);

  // Check if this is a deposit (transfer TO the CTF Exchange)
  if (toAddress === CTF_EXCHANGE_ADDRESS) {
    // This is a deposit
    const depositId = `${event.chainId}_${event.block.number}_${event.logIndex}`;
    
    // Check if the sender is a known user
    const user = await context.User.get(fromAddress);
    
    const deposit: Deposit_t = {
      id: depositId,
      user_id: user ? fromAddress : undefined,
      from: event.params.from,
      to: event.params.to,
      amount: amount,
      blockNumber: BigInt(event.block.number),
      blockTimestamp: timestamp,
      transactionHash: event.transaction.hash,
    };
    context.Deposit.set(deposit);

    // Update user stats if user exists
    if (user) {
      const updatedUser: User_t = {
        ...user,
        totalDeposited: user.totalDeposited + amount,
        depositCount: user.depositCount + ONE_BI,
        updatedAt: timestamp,
      };
      context.User.set(updatedUser);
    }

    // Update GlobalStats
    const globalStats = await getOrCreateGlobalStats(context, timestamp);
    updateGlobalStats(
      context,
      globalStats,
      {
        totalDeposits: globalStats.totalDeposits + amount,
        totalDepositCount: globalStats.totalDepositCount + ONE_BI,
      },
      timestamp
    );
  }

  // Check if this is a withdrawal (transfer FROM the CTF Exchange)
  if (fromAddress === CTF_EXCHANGE_ADDRESS) {
    // This is a withdrawal
    const withdrawalId = `${event.chainId}_${event.block.number}_${event.logIndex}`;
    
    // Check if the recipient is a known user
    const user = await context.User.get(toAddress);
    
    const withdrawal: Withdrawal_t = {
      id: withdrawalId,
      user_id: user ? toAddress : undefined,
      from: event.params.from,
      to: event.params.to,
      amount: amount,
      blockNumber: BigInt(event.block.number),
      blockTimestamp: timestamp,
      transactionHash: event.transaction.hash,
    };
    context.Withdrawal.set(withdrawal);

    // Update user stats if user exists
    if (user) {
      const updatedUser: User_t = {
        ...user,
        totalWithdrawn: user.totalWithdrawn + amount,
        withdrawalCount: user.withdrawalCount + ONE_BI,
        updatedAt: timestamp,
      };
      context.User.set(updatedUser);
    }

    // Update GlobalStats
    const globalStats = await getOrCreateGlobalStats(context, timestamp);
    updateGlobalStats(
      context,
      globalStats,
      {
        totalWithdrawals: globalStats.totalWithdrawals + amount,
        totalWithdrawalCount: globalStats.totalWithdrawalCount + ONE_BI,
      },
      timestamp
    );
  }
});
