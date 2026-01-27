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
} from "generated";

CTFExchange.FeeCharged.handler(async ({ event, context }) => {
  const entity: CTFExchange_FeeCharged = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    receiver: event.params.receiver,
    tokenId: event.params.tokenId,
    amount: event.params.amount,
  };

  context.CTFExchange_FeeCharged.set(entity);
});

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

CTFExchange.OrderCancelled.handler(async ({ event, context }) => {
  const entity: CTFExchange_OrderCancelled = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    orderHash: event.params.orderHash,
  };

  context.CTFExchange_OrderCancelled.set(entity);
});

CTFExchange.OrderFilled.handler(async ({ event, context }) => {
  const entity: CTFExchange_OrderFilled = {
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

  context.CTFExchange_OrderFilled.set(entity);
});

CTFExchange.OrdersMatched.handler(async ({ event, context }) => {
  const entity: CTFExchange_OrdersMatched = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    takerOrderHash: event.params.takerOrderHash,
    takerOrderMaker: event.params.takerOrderMaker,
    makerAssetId: event.params.makerAssetId,
    takerAssetId: event.params.takerAssetId,
    makerAmountFilled: event.params.makerAmountFilled,
    takerAmountFilled: event.params.takerAmountFilled,
  };

  context.CTFExchange_OrdersMatched.set(entity);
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

CTFExchange.TokenRegistered.handler(async ({ event, context }) => {
  const entity: CTFExchange_TokenRegistered = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    token0: event.params.token0,
    token1: event.params.token1,
    conditionId: event.params.conditionId,
  };

  context.CTFExchange_TokenRegistered.set(entity);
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

SafeProxyFactory.ProxyCreation.handler(async ({ event, context }) => {
  const entity: SafeProxyFactory_ProxyCreation = {
    id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
    proxy: event.params.proxy,
    owner: event.params.owner,
  };

  context.SafeProxyFactory_ProxyCreation.set(entity);
});
