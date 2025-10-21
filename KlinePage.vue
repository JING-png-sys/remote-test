<template>
  <div class="kline-page">
    <!-- 顶部导航栏 -->
    <div class="top-navbar">
      <button class="back-button" @click="goBack">
        &lt;
      </button>
      <div class="stock-title-area">
        <h1 class="stock-title">
          <div class="stock-name">{{ name || '利通科技' }}</div>
          <span class="stock-code">{{ code || '920225' }}</span>
        </h1>
      </div>
      <div class="top-actions">
        <button class="search-button">
          <span class="search-icon">搜索</span>
        </button>
      </div>
    </div>

    <!-- 价格信息区域 -->
    <div class="price-section">
      <!-- 价格主要信息 -->
      <div class="price-main">
        <div class="current-price" :class="priceData.isUp ? 'up' : 'down'">
          {{ priceData.currentPrice || '--' }}
        </div>
        <div class="price-change" :class="priceData.isUp ? 'up' : 'down'">
          <span class="change-amount">{{ priceData.priceChange || '--' }}</span>
          <span class="change-percent">{{ priceData.priceChangePercent || '--' }}</span>
        </div>
      </div>

      <!-- 持仓信息显示 -->
      <div class="holdings-section">
        <div class="holdings-title">持仓信息</div>
        <div class="holdings-content">
          <div class="holdings-item">
            <span class="holdings-label">持仓股数</span>
            <span class="holdings-value">{{ holdings }} 股</span>
          </div>
          <div class="holdings-item" v-if="holdings > 0">
            <span class="holdings-label">平均成本</span>
            <span class="holdings-value">¥{{ averageCost.toFixed(2) }}</span>
          </div>
          <div class="holdings-item">
            <span class="holdings-label">当前余额</span>
            <span class="holdings-value">¥{{ balance }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- K线类型选择区域 -->
    <div class="chart-toolbar">
      <div class="k-type-tabs">
        <button 
          v-for="tab in kTypes" 
          :key="tab.value"
          :class="['k-type-tab', { active: currentKType === tab.value }]"
          @click="setCurrentKType(tab.value)"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- BS标记控制 -->
      <div class="bs-controls">
        <button 
          class="bs-toggle" 
          :class="{ active: showBSMarkers }"
          @click="toggleBSMarkers"
        >
          {{ showBSMarkers ? '隐藏BS' : '显示BS' }}
        </button>
        <button 
          class="bs-clear" 
          @click="clearBSMarkers"
          :disabled="!canClearBSMarkers"
        >
          清空BS
        </button>
      </div>
    </div>

    <!-- 指标选择区域 -->
    <div class="indicators-selection">
      <div class="indicator-selects">
        <!-- 主图指标选择 -->
        <div class="indicator-group">
          <label class="indicator-label">主图</label>
          <select class="indicator-select" v-model="selectedMainIndicator" @change="onMainIndicatorChange">
            <option value="">无</option>
            <option v-for="indicator in mainIndicators" :key="indicator" :value="indicator">{{ indicator }}</option>
          </select>
        </div>

        <!-- 副图指标选择 -->
        <div class="indicator-group">
          <label class="indicator-label">副图</label>
          <select class="indicator-select" v-model="selectedSubIndicator" @change="onSubIndicatorChange">
            <option value="">无</option>
            <option v-for="indicator in subIndicators" :key="indicator" :value="indicator">{{ indicator }}</option>
          </select>
        </div>

        <!-- 自定义天数选择 -->
        <div class="indicator-group custom-days-group">
          <label class="indicator-label">天数</label>
          <div class="days-input-wrapper">
            <input 
              type="number" 
              v-model.number="customDays" 
              class="days-input" 
              placeholder="天数"
              min="1"
              max="3650"
            />
            <button class="confirm-btn" @click="confirmCustomDays">确认</button>
          </div>
        </div>

        <!-- 除权按钮 -->
        <button class="adjust-button" @click="toggleAdjustType">
          <span class="adjust-text">{{ adjustType === 'qfq' ? '前复权' : '不复权' }}</span>
        </button>
      </div>
    </div>

    <!-- K线图显示区域 -->
    <div class="chart-section">
      <div class="k-line-wrapper">
        <div id="k-line-chart" class="k-line-render-container"></div>
      </div>
    </div>

    <!-- BS标记信息面板 -->
    <div v-if="selectedBSMarker" class="bs-info-panel">
      <div class="bs-info-header">
        <h3>买卖点详情</h3>
        <button class="close-btn" @click="selectedBSMarker = null">×</button>
      </div>
      <div class="bs-info-content">
        <div class="bs-info-item">
          <span class="bs-info-label">类型:</span>
          <span :class="['bs-info-value', selectedBSMarker.type === 'buy' ? 'buy' : 'sell']">
            {{ selectedBSMarker.type === 'buy' ? '买入' : '卖出' }}
          </span>
        </div>
        <div class="bs-info-item">
          <span class="bs-info-label">价格:</span>
          <span class="bs-info-value">{{ selectedBSMarker.price }}</span>
        </div>
        <div class="bs-info-item">
          <span class="bs-info-label">日期:</span>
          <span class="bs-info-value">{{ selectedBSMarker.date }}</span>
        </div>
        <div class="bs-info-item">
          <span class="bs-info-label">理由:</span>
          <span class="bs-info-value">{{ selectedBSMarker.reason }}</span>
        </div>
        <div class="bs-info-actions">
          <button class="bs-delete-btn" @click="deleteBSMarker(selectedBSMarker.id)">删除</button>
        </div>
      </div>
    </div>

    <!-- 加载状态和错误提示 -->
    <div v-if="isLoading" class="loading-indicator">
      加载中...
    </div>
    <div v-if="errorMessage" class="error-message">
      {{ errorMessage }}
    </div>

    <!-- 买入卖出操作区域 -->
    <div class="trade-actions">
      <div class="action-buttons">
        <button class="sell-button" @click="handleSell" :disabled="holdings <= 0">卖出</button>
        <button class="buy-button" @click="handleBuy">买入</button>
      </div>
    </div>

    <!-- 交易确认对话框 -->
    <div v-if="showTradeConfirm" class="trade-dialog-overlay" @click="cancelBuy">
      <div class="trade-dialog" @click.stop>
        <div class="trade-dialog-header">
          <h3>{{ tradeType === 'buy' ? '买入确认' : '卖出确认' }}</h3>
          <button class="close-btn" @click="cancelBuy">×</button>
        </div>
        <div class="trade-dialog-content">
          <div class="trade-info-item">
            <span class="trade-info-label">股票代码:</span>
            <span class="trade-info-value">{{ code }} - {{ name }}</span>
          </div>
          <div class="trade-info-item">
            <span class="trade-info-label">当前价格:</span>
            <span class="trade-info-value">{{ ((priceData?.currentPrice && parseFloat(priceData.currentPrice)) || basePrice.value).toFixed(2) }}</span>
          </div>
          <div class="trade-info-item">
            <span class="trade-info-label">{{ tradeType === 'buy' ? '可买入股数:' : '可卖出股数:' }}</span>
            <span class="trade-info-value">{{ tradeType === 'buy' ? buyQuantity : sellQuantity }} 股</span>
          </div>
          <div class="trade-info-item">
            <span class="trade-info-label">{{ tradeType === 'buy' ? '选择买入股数:' : '选择卖出股数:' }}</span>
            <div class="quantity-selector">
              <input 
                type="number" 
                v-model.number="userTradeQuantity" 
                @input="updateTradeQuantity(userTradeQuantity)"
                :min="0" 
                :max="tradeType === 'buy' ? buyQuantity : sellQuantity" 
                :step="100"
                class="quantity-input"
              />
              <div class="quantity-buttons">
                <button @click="updateTradeQuantity(userTradeQuantity + 100)" class="quantity-btn">+100</button>
                <button @click="updateTradeQuantity(userTradeQuantity - 100)" class="quantity-btn">-100</button>
                <button @click="updateTradeQuantity(tradeType === 'buy' ? buyQuantity : sellQuantity)" class="quantity-btn">{{ tradeType === 'buy' ? '满仓' : '全卖' }}</button>
              </div>
            </div>
          </div>
          <div class="trade-info-item">
            <span class="trade-info-label">当前余额:</span>
            <span class="trade-info-value">¥{{ balance }}</span>
          </div>
          <div class="trade-info-item">
            <span class="trade-info-label">{{ tradeType === 'buy' ? '买入后剩余:' : '卖出后余额:' }}</span>
            <span class="trade-info-value">¥{{ remainingBalance }}</span>
          </div>
        </div>
        <div class="trade-dialog-actions">
          <button class="trade-cancel-btn" @click="cancelBuy">取消</button>
          <button class="trade-confirm-btn" @click="confirmTrade">确认{{ tradeType === 'buy' ? '买入' : '卖出' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ==================== 基础样式重置 ==================== */
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}
/* ==================== 页面主容器 ==================== */
.kline-page {
  height: 100vh;
  background-color: #f5f5f5;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  display: flex;
  flex-direction: column;
}
/* 自定义滚动条 */
.kline-page::-webkit-scrollbar {
  width: 8px;
}
.kline-page::-webkit-scrollbar-track {
  background: #f1f1f1;
}
.kline-page::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}
.kline-page::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
/* ==================== 导航栏 ==================== */
.top-navbar {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background-color: #fff;
  border-bottom: 1px solid #e0e0e0;
  flex-shrink: 0;
}
.back-button {
  padding: 8px 12px;
  border: none;
  background-color: transparent;
  color: #333;
  font-size: 20px;
  cursor: pointer;
  margin-right: 12px;
}
.stock-title-area {
  flex: 1;
  text-align: left;
}
.stock-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.stock-name {
  font-size: 16px;
}
.stock-code {
  font-size: 12px;
  color: #666;
  font-weight: normal;
}
.search-button {
  background: none;
  border: none;
  font-size: 14px;
  color: #333;
  cursor: pointer;
  padding: 8px;
}
/* ==================== 价格信息区域 ==================== */
.price-section {
  background-color: #fff;
  padding: 16px;
  border-bottom: 1px solid #e0e0e0;
  flex-shrink: 0;
}
.price-main {
  display: flex;
  align-items: baseline;
  margin-bottom: 12px;
  flex-wrap: wrap;
  gap: 12px;
}
.current-price {
  font-size: 28px;
  font-weight: 600;
  line-height: 1.2;
}
.current-price.up {
  color: #f30625;
}
.current-price.down {
  color: #27f307;
}
.price-change {
  display: flex;
  flex-direction: row;
  align-items: baseline;
  gap: 8px;
}
.change-amount,
.change-percent {
  font-size: 14px;
}
.price-change.up .change-amount,
.price-change.up .change-percent {
  color: #f30625;
}
.price-change.down .change-amount,
.price-change.down .change-percent {
  color: #27f307;
}
/* ==================== 持仓信息样式 ==================== */
.holdings-section {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 12px;
  border: 1px solid #e9ecef;
}
.holdings-title {
  font-size: 12px;
  font-weight: 600;
  color: #666;
  margin-bottom: 8px;
  text-align: center;
}
.holdings-content {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
  gap: 8px;
}
.holdings-item {
  text-align: center;
  background: white;
  border-radius: 6px;
  padding: 8px 6px;
  border: 1px solid #eee;
}
.holdings-label {
  display: block;
  font-size: 11px;
  color: #666;
  margin-bottom: 4px;
}
.holdings-value {
  display: block;
  font-size: 14px;
  font-weight: bold;
  color: #2c3e50;
}
/* ==================== K线类型选择和工具区域 ==================== */
.chart-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: #fff;
  padding: 12px 16px;
  border-bottom: 1px solid #e0e0e0;
  flex-shrink: 0;
  gap: 12px;
  flex-wrap: wrap;
}
.k-type-tabs {
  display: flex;
  gap: 4px;
  background-color: #f0f0f0;
  border-radius: 6px;
  padding: 3px;
}
.k-type-tab {
  padding: 6px 16px;
  border: none;
  background-color: transparent;
  color: #666;
  cursor: pointer;
  font-size: 13px;
  border-radius: 4px;
  transition: all 0.2s ease;
  white-space: nowrap;
}
.k-type-tab.active {
  background-color: #fff;
  color: #333;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}
/* BS标记控制 */
.bs-controls {
  display: flex;
  gap: 8px;
}
.bs-toggle,
.bs-clear {
  padding: 6px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  background-color: #fff;
  color: #666;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s ease;
  white-space: nowrap;
}
.bs-toggle:hover,
.bs-clear:hover {
  background-color: #f5f5f5;
}
.bs-toggle.active {
  background-color: #409eff;
  color: #fff;
  border-color: #409eff;
}
.bs-clear:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
/* ==================== 指标选择区域样式 ==================== */
.indicators-selection {
  background-color: #ffffff;
  padding: 12px 16px;
  border-bottom: 1px solid #e0e0e0;
  flex-shrink: 0;
}
.indicator-selects {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}
.indicator-group {
  display: flex;
  align-items: center;
  gap: 6px;
}
.indicator-label {
  font-size: 12px;
  color: #666;
  white-space: nowrap;
}
.indicator-select {
  padding: 6px 10px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 12px;
  background-color: #fff;
  color: #333;
  cursor: pointer;
  outline: none;
  min-width: 80px;
}
.indicator-select:hover {
  border-color: #ccc;
}
.indicator-select:focus {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}
.custom-days-group {
  flex: 1;
  min-width: 140px;
}
.days-input-wrapper {
  display: flex;
  gap: 4px;
}
.days-input {
  flex: 1;
  min-width: 60px;
  height: 32px;
  border: 1px solid #ddd;
  border-radius: 6px;
  padding: 0 8px;
  font-size: 12px;
}
.confirm-btn {
  padding: 6px 12px;
  background-color: #1a73e8;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}
.adjust-button {
  display: flex;
  align-items: center;
  background: none;
  border: 1px solid #ddd;
  border-radius: 6px;
  padding: 6px 12px;
  font-size: 12px;
  color: #666;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}
.adjust-button:hover {
  background-color: #f5f5f5;
}
/* ==================== 图表区域 ==================== */
.chart-section {
  flex: 1;
  background-color: #fff;
  border-bottom: 1px solid #e0e0e0;
  overflow: hidden;
  position: relative;
  min-height: 400px;
}
.k-line-wrapper {
  width: 100%;
  height: 100%;
}
.k-line-render-container {
  width: 100%;
  height: 100%;
}
/* ==================== BS标记信息面板 ==================== */
.bs-info-panel {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 90%;
  max-width: 400px;
  background-color: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  z-index: 1000;
}
.bs-info-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #e0e0e0;
}
.bs-info-header h3 {
  margin: 0;
  font-size: 16px;
  color: #333;
}
.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  color: #999;
  cursor: pointer;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.close-btn:hover {
  color: #666;
}
.bs-info-content {
  padding: 16px;
}
.bs-info-item {
  display: flex;
  margin-bottom: 12px;
}
.bs-info-label {
  width: 70px;
  font-size: 14px;
  color: #666;
  margin-right: 8px;
}
.bs-info-value {
  flex: 1;
  font-size: 14px;
  color: #333;
}
.bs-info-value.buy {
  color: #27f307;
  font-weight: 500;
}
.bs-info-value.sell {
  color: #f30625;
  font-weight: 500;
}
.bs-info-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
.bs-delete-btn {
  padding: 8px 16px;
  background-color: #f30625;
  color: #fff;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
}
.bs-delete-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}
.bs-delete-btn:hover:not(:disabled) {
  background-color: #d90520;
}
/* ==================== 数量选择器样式 ==================== */
.quantity-selector {
  margin-top: 8px;
  width: 100%;
}
.quantity-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  margin-bottom: 10px;
  text-align: center;
  font-size: 14px;
  background: white;
}
.quantity-input:focus {
  outline: none;
  border-color: #007bff;
  box-shadow: 0 0 0 2px rgba(0, 123, 255, 0.1);
}
.quantity-buttons {
  display: flex;
  justify-content: space-between;
  gap: 6px;
}
.quantity-btn {
  flex: 1;
  padding: 10px 6px;
  background: #007bff;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s ease;
}
.quantity-btn:hover {
  background: #0056b3;
}
.quantity-btn:active {
  transform: scale(0.98);
}
/* ==================== 交易确认对话框样式 ==================== */
.trade-dialog-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}
.trade-dialog {
  width: 90%;
  max-width: 450px;
  background-color: #fff;
  border-radius: 12px;
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.15);
  max-height: 90vh;
  overflow-y: auto;
}
.trade-dialog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #eee;
}
.trade-dialog-header h3 {
  margin: 0;
  font-size: 16px;
  color: #333;
}
.trade-dialog-content {
  padding: 16px;
}
.trade-info-item {
  display: flex;
  flex-direction: column;
  margin-bottom: 14px;
  padding-bottom: 14px;
  border-bottom: 1px solid #f0f0f0;
}
.trade-info-label {
  font-size: 12px;
  color: #666;
  margin-bottom: 4px;
}
.trade-info-value {
  font-size: 14px;
  color: #333;
  font-weight: 500;
}
.trade-dialog-actions {
  display: flex;
  justify-content: flex-end;
  padding: 16px;
  border-top: 1px solid #eee;
  gap: 12px;
}
.trade-cancel-btn {
  padding: 10px 24px;
  background-color: #f0f0f0;
  color: #666;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
}
.trade-confirm-btn {
  padding: 10px 24px;
  background-color: #409eff;
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
}
.trade-confirm-btn:hover {
  background-color: #337ecc;
}
/* ==================== 加载状态和错误提示 ==================== */
.loading-indicator {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background-color: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 12px 24px;
  border-radius: 6px;
  font-size: 14px;
  z-index: 10;
}
.error-message {
  color: #f30625;
  font-size: 14px;
  text-align: center;
  margin: 8px 16px;
  padding: 12px;
  background-color: #fff2f0;
  border: 1px solid #ffccc7;
  border-radius: 6px;
}
/* ==================== 买入卖出操作区域样式 ==================== */
.trade-actions {
  background-color: #fff;
  padding: 16px;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.1);
  flex-shrink: 0;
}
.action-buttons {
  display: flex;
  gap: 12px;
}
.sell-button,
.buy-button {
  flex: 1;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  -webkit-tap-highlight-color: transparent;
  padding: 14px 0;
}
.sell-button {
  background-color: #f30625;
  color: #fff;
}
.buy-button {
  background-color: #27f307;
  color: #fff;
}
.sell-button:disabled {
  background-color: #ffcccc;
  cursor: not-allowed;
}
.sell-button:active:not(:disabled),
.buy-button:active {
  opacity: 0.8;
  transform: scale(0.98);
}
/* ==================== 响应式布局 - 平板 ==================== */
@media (min-width: 768px) {
  .holdings-content {
    grid-template-columns: repeat(3, 1fr);
  }
  
  .bs-info-panel {
    position: absolute;
    top: 20px;
    right: 20px;
    left: auto;
    transform: none;
    width: 350px;
  }
  
  .trade-info-item {
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
  }
  
  .trade-info-label {
    margin-bottom: 0;
  }
}
/* ==================== 响应式布局 - 桌面 ==================== */
@media (min-width: 1024px) {
  .kline-page {
    max-width: 1400px;
    margin: 0 auto;
  }
  
  .chart-section {
    min-height: 600px;
  }
}
/* ==================== 响应式布局 - 小屏幕优化 ==================== */
@media (max-width: 480px) {
  .top-navbar {
    padding: 10px 12px;
  }
  
  .stock-title {
    font-size: 14px;
  }
  
  .stock-code {
    font-size: 11px;
  }
  
  .price-section {
    padding: 12px;
  }
  
  .current-price {
    font-size: 24px;
  }
  
  .change-amount,
  .change-percent {
    font-size: 12px;
  }
  
  .chart-toolbar {
    padding: 10px 12px;
  }
  
  .k-type-tab {
    padding: 5px 12px;
    font-size: 12px;
  }
  
  .bs-toggle,
  .bs-clear {
    padding: 5px 10px;
    font-size: 11px;
  }
  
  .indicators-selection {
    padding: 10px 12px;
  }
  
  .indicator-label {
    font-size: 11px;
  }
  
  .indicator-select,
  .days-input,
  .confirm-btn,
  .adjust-button {
    font-size: 11px;
    padding: 5px 8px;
  }
  
  .chart-section {
    min-height: 350px;
  }
  
  .trade-actions {
    padding: 12px;
  }
  
  .sell-button,
  .buy-button {
    padding: 12px 0;
    font-size: 14px;
  }
}
</style>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { init, dispose, registerStyles } from 'klinecharts'
import { getKlineData } from '@/api/stock/stock'
import type { KlineData } from '@/types/stock'
// 定义图表数据接口
interface ChartData {
  close: number
  high: number
  low: number
  open: number
  timestamp: number
  volume: number
  turnover?: number
}
// 定义BS标记接口
interface BSMarker {
  id: string
  type: 'buy' | 'sell'
  price: number
  timestamp: number
  date: string
  reason: string
  shapeId?: string
}
// ======= 响应式数据 =======
const route = useRoute()
const router = useRouter()
const code: string = route.query.code as string || '002402'
const name: string = route.query.name as string || ''
const isLoading = ref(false)
const errorMessage = ref('')
const buyPrice = ref('')
const sellPrice = ref('')
const balance = ref('100000.00')
const buyQuantity = ref(0)
const sellQuantity = ref(0)
const userTradeQuantity = ref(0)
const remainingBalance = ref('')
const showTradeConfirm = ref(false)
const tradeType = ref<'buy' | 'sell'>('buy')
const holdings = ref(0)
const averageCost = ref(0)
const showBSMarkers = ref(true)
const bsMarkers = ref<BSMarker[]>([])
const selectedBSMarker = ref<BSMarker | null>(null)
const canClearBSMarkers = computed(() => {
  return bsMarkers.value.length > 0
})
const currentKType = ref('daily')
const selectedMainIndicator = ref('MA')
const selectedSubIndicator = ref('VOL')
const adjustType = ref('qfq')
const daysRange = ref(30)
const customDays = ref<number>(30)
const useCustomDays = ref<boolean>(false)
const currentKlineData = ref({
  date: '',
  open: '',
  high: '',
  low: '',
  close: '',
  volume: ''
})
const dataCache = ref<Record<string, ChartData[]>>({
  daily: [],
  weekly: [],
  monthly: []
})
const basePrice = ref(100 + Math.random() * 50)
const priceData = ref({
  currentPrice: '',
  priceChange: '',
  priceChangePercent: '',
  high: '',
  low: '',
  open: '',
  turnoverRate: '',
  amount: '',
  volumeRatio: '',
  isUp: true
})
const mainIndicators = ['MA', 'EMA', 'BOLL', 'SAR']
const subIndicators = ['VOL', 'MACD', 'KDJ', 'RSI']
const activeMainIndicator = ref('MA')
const activeSubIndicator = ref('VOL')
const kTypes = [
  { label: '日K', value: 'daily' },
  { label: '周K', value: 'weekly' },
  { label: '月K', value: 'monthly' },
]
let chart: any = null
// ======= 监听器 =======
watch(currentKType, (newType) => {
  if (newType === 'daily') daysRange.value = 30
  else if (newType === 'weekly') daysRange.value = 52
  else if (newType === 'monthly') daysRange.value = 12
  
  useCustomDays.value = false
  handleQuery()
})
const confirmCustomDays = async () => {
  if (customDays.value >= 1 && customDays.value <= 3650) {
    useCustomDays.value = true
    daysRange.value = customDays.value
    handleQuery()
  } else {
    alert('请输入1-3650之间的天数')
  }
}
watch(daysRange, () => {
  handleQuery()
})
watch(adjustType, () => {
  handleQuery()
})
watch(showBSMarkers, (newValue) => {
  if (newValue) {
    renderBSMarkers()
  } else {
    removeAllBSMarkers()
  }
})
// ======= 工具函数 =======
const formatVolume = (volume: number): string => {
  if (volume >= 100000000) {
    return (volume / 100000000).toFixed(2) + '亿'
  } else if (volume >= 10000) {
    return (volume / 10000).toFixed(2) + '万'
  }
  return volume.toString()
}
const formatAmount = (amount: number): string => {
  if (amount >= 100000000) {
    return (amount / 100000000).toFixed(2) + '亿元'
  } else if (amount >= 10000) {
    return (amount / 10000).toFixed(2) + '万元'
  }
  return amount.toFixed(2) + '元'
}
const calculateDateRange = () => {
  const end = new Date()
  const start = new Date()
  start.setDate(end.getDate() - daysRange.value)
  
  return {
    startDate: start.toISOString().split('T')[0].replace(/-/g, ''),
    endDate: end.toISOString().split('T')[0].replace(/-/g, '')
  }
}
const generateMockKlineData = (days: number, kType: string): ChartData[] => {
  const data: ChartData[] = []
  const now = new Date()
  let currentPrice = basePrice.value
  
  let interval = 1
  let volatility = 5
  
  switch (kType) {
    case 'daily':
      interval = 1
      volatility = 5
      break
    case 'weekly':
      interval = 7
      volatility = 15
      break
    case 'monthly':
      interval = 30
      volatility = 30
      break
  }
  
  for (let i = days; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i * interval)
    
    const open = currentPrice
    const change = (Math.random() - 0.5) * volatility
    const close = open + change
    const high = Math.max(open, close) + Math.random() * volatility * 0.4
    const low = Math.min(open, close) - Math.random() * volatility * 0.4
    const volume = Math.floor(Math.random() * 1000000) + 100000
    const turnover = volume * (open + close) / 2
    
    data.push({
      open,
      close,
      high,
      low,
      timestamp: date.getTime(),
      volume,
      turnover
    })
    
    currentPrice = close
  }
  
  return data
}
// ======= BS标记相关函数（改进版） =======
const toggleBSMarkers = () => {
  showBSMarkers.value = !showBSMarkers.value
}
const clearBSMarkers = () => {
  removeAllBSMarkers()
  bsMarkers.value = []
  selectedBSMarker.value = null
}
const deleteBSMarker = (id: string) => {
  const marker = bsMarkers.value.find(m => m.id === id)
  if (marker && chart) {
    try {
      // 使用klinecharts API移除标记
      if (marker.shapeId) {
        chart.removeOverlay(marker.shapeId)
      }
    } catch (error) {
      console.warn('移除BS标记失败:', error)
    }
    
    bsMarkers.value = bsMarkers.value.filter(m => m.id !== id)
    selectedBSMarker.value = null
  }
}
const removeAllBSMarkers = () => {
  if (!chart) return
  
  try {
    // 移除所有BS标记
    bsMarkers.value.forEach(marker => {
      if (marker.shapeId) {
        try {
          chart.removeOverlay(marker.shapeId)
        } catch (e) {
          console.warn('移除标记失败:', e)
        }
      }
    })
  } catch (error) {
    console.warn('移除所有BS标记时出错:', error)
  }
}
const renderBSMarkers = () => {
  if (!chart || !bsMarkers.value.length) return
  
  try {
    // 先清除现有标记
    removeAllBSMarkers()
    
    // 渲染每个BS标记
    bsMarkers.value.forEach(marker => {
      try {
        // 使用klinecharts的createOverlay方法创建标记
        // 修正颜色：买入绿色，卖出红色
        const overlayId = chart.createOverlay({
          name: 'simpleAnnotation',
          points: [{
            timestamp: marker.timestamp,
            value: marker.price
          }],
          styles: {
            point: {
              color: marker.type === 'buy' ? '#27f307' : '#f30625',  // 买入绿色，卖出红色
              borderColor: '#fff',
              borderSize: 2,
              radius: 6,
              activeColor: marker.type === 'buy' ? '#1fa005' : '#c10519',
              activeBorderColor: '#fff',
              activeBorderSize: 3,
              activeRadius: 8
            }
          },
          onDoubleClick: () => {
            selectedBSMarker.value = marker
            return true
          },
          onClick: () => {
            selectedBSMarker.value = marker
            return true
          }
        })
        
        // 保存overlayId以便后续删除
        marker.shapeId = overlayId
      } catch (e) {
        console.warn('创建BS标记失败:', marker, e)
      }
    })
  } catch (error) {
    console.error('渲染BS标记出错:', error)
  }
}
// ======= 图表操作函数 =======
const goBack = () => {
  router.back()
}
const setCurrentKType = (type: string) => {
  currentKType.value = type
}
const toggleAdjustType = () => {
  adjustType.value = adjustType.value === 'qfq' ? 'none' : 'qfq'
}
const handleBuy = () => {
  try {
    tradeType.value = 'buy'
    
    if (!priceData.value || !priceData.value.currentPrice) {
      showError('无法获取当前价格')
      return
    }
    
    const currentPrice = parseFloat(priceData.value.currentPrice)
    const currentBalance = parseFloat(balance.value)
    
    const maxQuantity = Math.floor(currentBalance / currentPrice / 100) * 100
    if (maxQuantity <= 0) {
      showError('余额不足')
      return
    }
    
    buyQuantity.value = maxQuantity
    userTradeQuantity.value = Math.min(100, maxQuantity)
    
    const cost = userTradeQuantity.value * currentPrice
    const remaining = currentBalance - cost
    
    buyPrice.value = currentPrice.toFixed(2)
    remainingBalance.value = remaining.toFixed(2)
    
    showTradeConfirm.value = true
  } catch (error) {
    console.error('处理买入时出错:', error)
    showError('操作失败，请重试')
  }
}
const handleSell = () => {
  try {
    tradeType.value = 'sell'
    
    if (holdings.value <= 0) {
      showError('没有持仓可卖出')
      return
    }
    
    if (!priceData.value || !priceData.value.currentPrice) {
      showError('无法获取当前价格')
      return
    }
    
    const currentPrice = parseFloat(priceData.value.currentPrice)
    
    const maxQuantity = Math.floor(holdings.value / 100) * 100
    sellQuantity.value = maxQuantity
    userTradeQuantity.value = Math.min(100, maxQuantity)
    
    const proceeds = userTradeQuantity.value * currentPrice
    const remaining = parseFloat(balance.value) + proceeds
    
    sellPrice.value = currentPrice.toFixed(2)
    remainingBalance.value = remaining.toFixed(2)
    
    showTradeConfirm.value = true
  } catch (error) {
    console.error('处理卖出时出错:', error)
    showError('操作失败，请重试')
  }
}
const updateTradeQuantity = (quantity: number) => {
  let validQuantity = Math.floor(quantity / 100) * 100
  validQuantity = Math.max(0, Math.min(validQuantity, tradeType.value === 'buy' ? buyQuantity.value : sellQuantity.value))
  
  userTradeQuantity.value = validQuantity
  
  const currentPrice = parseFloat(priceData.value.currentPrice) || basePrice.value
  const currentBalance = parseFloat(balance.value)
  
  if (tradeType.value === 'buy') {
    const cost = userTradeQuantity.value * currentPrice
    remainingBalance.value = (currentBalance - cost).toFixed(2)
  } else {
    const proceeds = userTradeQuantity.value * currentPrice
    remainingBalance.value = (currentBalance + proceeds).toFixed(2)
  }
}

// ======= 修复后的确认交易函数 =======
const confirmTrade = () => {
  if (userTradeQuantity.value <= 0) {
    showError(`请选择${tradeType.value === 'buy' ? '买入' : '卖出'}数量`)
    return
  }
  
  try {
    const currentPriceValue = parseFloat(priceData.value.currentPrice) || basePrice.value
    
    // 获取当前K线数据的最新时间戳
    let markerTimestamp = Date.now()
    let markerDate = new Date().toISOString().split('T')[0]
    
    // 如果有K线数据，使用最新K线的时间戳
    const cacheKey = `${code}_${currentKType.value}_${adjustType.value}`
    const cachedData = dataCache.value[cacheKey]
    if (cachedData && cachedData.length > 0) {
      const latestKline = cachedData[cachedData.length - 1]
      markerTimestamp = latestKline.timestamp
      markerDate = new Date(markerTimestamp).toISOString().split('T')[0]
    }
    
    if (tradeType.value === 'buy') {
      balance.value = remainingBalance.value
      
      const totalCost = holdings.value * averageCost.value + userTradeQuantity.value * currentPriceValue
      holdings.value += userTradeQuantity.value
      averageCost.value = totalCost / holdings.value
      
      const buyMarker: BSMarker = {
        id: `buy_${markerTimestamp}`,
        type: 'buy',
        price: currentPriceValue,
        timestamp: markerTimestamp,
        date: markerDate,
        reason: `手动买入 ${userTradeQuantity.value} 股`
      }
      
      bsMarkers.value.push(buyMarker)
    } else {
      balance.value = remainingBalance.value
      holdings.value -= userTradeQuantity.value
      
      const sellMarker: BSMarker = {
        id: `sell_${markerTimestamp}`,
        type: 'sell',
        price: currentPriceValue,
        timestamp: markerTimestamp,
        date: markerDate,
        reason: `手动卖出 ${userTradeQuantity.value} 股`
      }
      
      bsMarkers.value.push(sellMarker)
    }
    
    showBSMarkers.value = true
    setTimeout(() => {
      if (showBSMarkers.value) {
        renderBSMarkers()
      }
    }, 100)
    
    showTradeConfirm.value = false
    alert(`${tradeType.value === 'buy' ? '买入' : '卖出'}成功`)
    
  } catch (error) {
    console.error(`确认${tradeType.value === 'buy' ? '买入' : '卖出'}时出错:`, error)
    showError('操作失败，请重试')
  }
}

const cancelBuy = () => {
  showTradeConfirm.value = false
}
const onMainIndicatorChange = () => {
  if (!chart) {
    showError('图表未初始化，请稍后再试')
    return
  }
  
  try {
    const activeSubIndicatorBackup = activeSubIndicator.value
    
    if (activeMainIndicator.value) {
      try {
        chart.removeIndicator(activeMainIndicator.value)
      } catch (e) {
        console.log(`指标 ${activeMainIndicator.value} 不存在，无需移除`)
      }
    }
    
    if (selectedMainIndicator.value) {
      chart.createIndicator(selectedMainIndicator.value, false, { id: 'candle_pane' })
      activeMainIndicator.value = selectedMainIndicator.value
    } else {
      activeMainIndicator.value = ''
    }
    
    if (activeSubIndicatorBackup && selectedSubIndicator.value === activeSubIndicatorBackup) {
      let paneId = 'sub_pane'
      if (activeSubIndicatorBackup === 'VOL') paneId = 'vol_pane'
      else if (activeSubIndicatorBackup === 'MACD') paneId = 'macd_pane'
      else if (activeSubIndicatorBackup === 'KDJ') paneId = 'kdj_pane'
      else if (activeSubIndicatorBackup === 'RSI') paneId = 'rsi_pane'
      
      try {
        chart.createIndicator(activeSubIndicatorBackup, false, { id: paneId })
        activeSubIndicator.value = activeSubIndicatorBackup
      } catch (e) {
        console.log(`重新添加副图指标 ${activeSubIndicatorBackup} 失败:`, e)
      }
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error)
    showError(`设置主图指标失败: ${errorMsg}`)
  }
}
const onSubIndicatorChange = () => {
  if (!chart) {
    showError('图表未初始化，请稍后再试')
    return
  }
  
  try {
    if (activeSubIndicator.value) {
      try {
        chart.removeIndicator(activeSubIndicator.value)
      } catch (e) {
        console.log(`指标 ${activeSubIndicator.value} 不存在，无需移除`)
      }
    }
    
    if (selectedSubIndicator.value) {
      let paneId = 'sub_pane'
      if (selectedSubIndicator.value === 'VOL') paneId = 'vol_pane'
      else if (selectedSubIndicator.value === 'MACD') paneId = 'macd_pane'
      else if (selectedSubIndicator.value === 'KDJ') paneId = 'kdj_pane'
      else if (selectedSubIndicator.value === 'RSI') paneId = 'rsi_pane'
      
      chart.createIndicator(selectedSubIndicator.value, false, { id: paneId })
      activeSubIndicator.value = selectedSubIndicator.value
    } else {
      activeSubIndicator.value = ''
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error)
    showError(`设置副图指标失败: ${errorMsg}`)
  }
}
const showError = (message: string) => {
  errorMessage.value = message
  setTimeout(() => {
    errorMessage.value = ''
  }, 3000)
}
const convertApiDataToChartData = (apiData: any): ChartData[] => {
  if (!apiData || typeof apiData !== 'object') {
    return []
  }
  
  const dataArray = apiData.data || apiData.items || apiData.kline || []
  
  if (!Array.isArray(dataArray) || dataArray.length === 0) {
    return []
  }
  
  return dataArray.map((item: any) => ({
    timestamp: item.timestamp || (item.date ? new Date(item.date).getTime() : Date.now()),
    open: Number(item.open || item.open_price || 0),
    close: Number(item.close || item.close_price || 0),
    high: Number(item.high || item.high_price || 0),
    low: Number(item.low || item.low_price || 0),
    volume: Number(item.volume || item.vol || 0),
    turnover: Number(item.turnover || item.amount || item.volume * item.close || 0)
  }))
}
const updatePriceInfo = (chartData: ChartData[]) => {
  if (!chartData || chartData.length === 0) return
  
  const latestData = chartData[chartData.length - 1]
  const previousData = chartData.length > 1 ? chartData[chartData.length - 2] : latestData
  
  const isUp = latestData.close >= previousData.close
  const changeAmount = (latestData.close - previousData.close).toFixed(2)
  const changePercent = ((latestData.close - previousData.close) / previousData.close * 100).toFixed(2) + '%'
  
  const totalAmount = chartData.reduce((sum, item) => sum + (item.turnover || 0), 0)
  const avgAmount = totalAmount / chartData.length
  const volumeRatio = avgAmount > 0 ? (latestData.turnover || 0) / avgAmount : 0
  
  priceData.value = {
    currentPrice: latestData.close.toFixed(2),
    priceChange: isUp ? '+' + changeAmount : changeAmount,
    priceChangePercent: isUp ? '+' + changePercent : changePercent,
    open: latestData.open.toFixed(2),
    high: latestData.high.toFixed(2),
    low: latestData.low.toFixed(2),
    turnoverRate: latestData.turnoverRate || '0%',
    amount: formatAmount(latestData.turnover || latestData.volume * latestData.close),
    volumeRatio: volumeRatio.toFixed(2),
    isUp
  }
}
const handleQuery = async () => {
  try {
    if (!chart) return
    
    isLoading.value = true
    errorMessage.value = ''
    
    const stockCode = code || '000001'
    const klineType = currentKType.value
    const adjust = adjustType.value
    
    const dateRange = calculateDateRange()
    
    let chartData: ChartData[] = []
    const cacheKey = `${stockCode}_${klineType}_${adjust}`
    
    if (dataCache.value[cacheKey]) {
      chartData = dataCache.value[cacheKey]
    } else {
      try {
        const response = await getKlineData(
          stockCode, 
          klineType, 
          dateRange.startDate, 
          dateRange.endDate, 
          adjust,
          15000
        )
        
        if (response?.data?.length > 0) {
          chartData = convertApiDataToChartData(response.data)
          dataCache.value[cacheKey] = chartData
        } else {
          chartData = generateMockKlineData(daysRange.value, klineType)
          dataCache.value[cacheKey] = chartData
        }
      } catch (apiError) {
        console.error('获取K线数据失败:', apiError)
        chartData = generateMockKlineData(daysRange.value, klineType)
        dataCache.value[cacheKey] = chartData
      }
    }
    
    if (chartData.length > 0) {
      chart.applyNewData(chartData)
      updatePriceInfo(chartData)
      
      if (showBSMarkers.value) {
        setTimeout(() => {
          renderBSMarkers()
        }, 100)
      }
    } else {
      throw new Error('没有可用的K线数据')
    }
    
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : '处理K线数据失败'
    console.error(errorMsg)
    showError(errorMsg)
  } finally {
    isLoading.value = false
  }
}
const initChart = () => {
  return init('k-line-chart', {
    layout: [
      {
        type: 'candle',
        options: {
          id: 'candle_pane',
          height: 100,
          dragEnabled: true,
          axis: {
            position: 'right',
            scrollZoomEnabled: true
          },
          crosshair: {
            horizontal: {
              show: true,
              style: 'dashed',
              color: '#8392A5',
              width: 1
            },
            vertical: {
              show: true,
              style: 'dashed',
              color: '#8392A5',
              width: 1
            }
          },
          grid: {
            horizontal: {
              show: true
            },
            vertical: {
              show: true
            }
          }
        }
      },
      {
        id: 'vol_pane',
        height: 100,
        axis: {
          position: 'right'
        }
      },
      {
        id: 'macd_pane',
        height: 100,
        axis: {
          position: 'right'
        }
      },
      {
        id: 'kdj_pane',
        height: 100,
        axis: {
          position: 'right'
        }
      },
      {
        id: 'rsi_pane',
        height: 100,
        axis: {
          position: 'right'
        }
      }
    ],
    locale: 'zh-CN',
    timezone: 'Asia/Shanghai',
    syncScale: true,
    syncScroll: true
  })
}
const resizeChart = () => {
  if (chart && typeof chart.resize === 'function') {
    chart.resize()
  }
}
registerStyles('customTheme', {
  grid: {
    show: true,
    horizontal: {
      show: true,
      size: 1,
      color: '#EDEDED',
      style: 'dash',
      dashedValue: [2, 2]
    },
    vertical: {
      show: true,
      size: 1,
      color: '#EDEDED',
      style: 'dashed',
      dashedValue: [2, 2]
    }
  },
  candle: {
    bar: {
      upColor: '#f30625ff',
      upBorderColor: '#f30625ff',
      upWickColor: '#f30625ff',
      downColor: '#27f307ff',
      downBorderColor: '#27f307ff',
      downWickColor: '#27f307ff'
    }
  },
  indicator: {
    ohlc: {
      compareRule: 'previous_close',
      upColor: 'rgba(249, 40, 85, .7)',
      downColor: 'rgba(45, 192, 142, .7)',
      noChangeColor: '#888888'
    },
    bars: [{
      style: 'fill',
      borderStyle: 'solid',
      borderSize: 1,
      borderDashedValue: [2, 2],
      upColor: 'rgba(249, 40, 85, .7)',
      downColor: 'rgba(45, 192, 142, .7)',
      noChangeColor: '#888888'
    }],
    lines: [
      {
        style: 'solid',
        smooth: false,
        size: 1,
        dashedValue: [2, 2],
        color: '#FF9600'
      }, 
      {
        style: 'solid',
        smooth: false,
        size: 1,
        dashedValue: [2, 2],
        color: '#935EBD'
      }, 
      {
        style: 'solid',
        smooth: false,
        size: 1,
        dashedValue: [2, 2],
        color: '#2196F3'
      }, 
      {
        style: 'solid',
        smooth: false,
        size: 1,
        dashedValue: [2, 2],
        color: '#4CAF50'
      }, 
      {
        style: 'solid',
        smooth: false,
        size: 1,
        dashedValue: [2, 2],
        color: '#01C5C4'
      }
    ],
    circles: [{
      style: 'fill',
      borderStyle: 'solid',
      borderSize: 1,
      borderDashedValue: [2, 2],
      upColor: 'rgba(249, 40, 85, .7)',
      downColor: 'rgba(45, 192, 142, .7)',
      noChangeColor: '#888888'
    }],
    lastValueMark: {
      show: false,
      text: {
        show: false
      }
    },
    tooltip: {
      offsetLeft: 4,
      offsetTop: 6,
      offsetRight: 4,
      offsetBottom: 6,
      showRule: 'hover',
      showType: 'standard',
      title: {
        show: true,
        showName: true,
        showParams: true,
        size: 12,
        family: 'Helvetica Neue',
        weight: 'normal',
        color: '#76808F',
        marginLeft: 8,
        marginTop: 4,
        marginRight: 8,
        marginBottom: 4
      },
      legend: {
        size: 12,
        family: 'Helvetica Neue',
        weight: 'normal',
        color: '#76808F',
        marginLeft: 8,
        marginTop: 4,
        marginRight: 8,
        marginBottom: 4,
        defaultValue: 'n/a'
      },
      features: []
    }
  }
})
onMounted(() => {
  try {
    isLoading.value = true
    chart = initChart()
    chart.setStyles('customTheme')
    
    chart.createIndicator('MA', false, { id: 'candle_pane' })
    chart.createIndicator('VOL', false, { id: 'vol_pane' })
    
    handleQuery()
    
    window.addEventListener('resize', resizeChart)
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : '图表初始化失败'
    console.error(errorMsg)
    showError(errorMsg)
  } finally {
    isLoading.value = false
  }
})
onUnmounted(() => {
  try {
    window.removeEventListener('resize', resizeChart)
    dispose('k-line-chart')
    chart = null
  } catch (error) {
    console.error('图表清理失败:', error)
  }
})
</script>