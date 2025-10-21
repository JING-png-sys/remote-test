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
        <div class="holdings-content">
          <div class="holdings-item">
            <span class="holdings-label">持仓</span>
            <span class="holdings-value">{{ holdings }} 股</span>
          </div>
          <div class="holdings-item" v-if="holdings > 0">
            <span class="holdings-label">成本</span>
            <span class="holdings-value">¥{{ averageCost.toFixed(2) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- K线类型选择区域 -->
    <div class="chart-toolbar">
      <div class="k-type-tabs">
        <button 
          v-for="(tab, index) in kTypes" 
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
          BS
        </button>
        <button 
          class="bs-clear" 
          @click="clearBSMarkers"
          :disabled="!canClearBSMarkers"
        >
          清空
        </button>
      </div>
    </div>

    <!-- 指标选择区域 -->
    <div class="indicators-selection">
      <div class="indicator-row">
        <!-- 主图指标选择 -->
        <div class="indicator-group">
          <label class="indicator-label">主图:</label>
          <select class="indicator-select" v-model="selectedMainIndicator" @change="onMainIndicatorChange">
            <option value="">无</option>
            <option v-for="indicator in mainIndicators" :key="indicator" :value="indicator">{{ indicator }}</option>
          </select>
        </div>
        
        <!-- 副图指标选择 -->
        <div class="indicator-group">
          <label class="indicator-label">副图:</label>
          <select class="indicator-select" v-model="selectedSubIndicator" @change="onSubIndicatorChange">
            <option value="">无</option>
            <option v-for="indicator in subIndicators" :key="indicator" :value="indicator">{{ indicator }}</option>
          </select>
        </div>
      </div>

      <div class="indicator-row">
        <!-- 自定义天数选择 -->
        <div class="indicator-group custom-days-container">
          <label class="indicator-label">天数:</label>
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
        <!-- BS标记容器 -->
        <div class="bs-markers-container" v-if="showBSMarkers">
          <div 
            v-for="marker in bsMarkers" 
            :key="marker.id"
            :class="['bs-marker-dot', marker.type]"
            :style="getBSMarkerStyle(marker)"
            @click="selectBSMarker(marker)"
          >
          </div>
        </div>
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
            <span class="trade-info-value">¥{{ remainingBalance}}</span>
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
/* 基础样式重置 */
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

/* 页面主容器 */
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
  width: 4px;
}

.kline-page::-webkit-scrollbar-track {
  background: #f1f1f1;
}

.kline-page::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 2px;
}

/* 导航栏 */
.top-navbar {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background-color: #fff;
  border-bottom: 1px solid #e0e0e0;
  min-height: 56px;
}

.back-button {
  padding: 8px 12px;
  border: none;
  background-color: transparent;
  color: #333;
  font-size: 18px;
  cursor: pointer;
}

.stock-title-area {
  flex: 1;
  text-align: left;
  margin-left: 12px;
}

.stock-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  display: flex; 
  align-items: center;
  flex-wrap: wrap;
}

.stock-name {
  margin-right: 8px;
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

/* 价格信息区域 */
.price-section {
  background-color: #fff;
  padding: 16px;
  border-bottom: 1px solid #e0e0e0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.price-main {
  display: flex;
  align-items: baseline;
  gap: 12px;
  flex-wrap: wrap;
} 

.current-price {
  font-size: 24px;
  font-weight: 600;
}

.current-price.up {
  color: #f30625;
}

.current-price.down {
  color: #27f307;
}

.price-change {
  display: flex;
  gap: 8px;
  align-items: baseline;
}

.change-amount, .change-percent {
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

/* 持仓信息样式 */
.holdings-section {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 12px;
  border: 1px solid #e9ecef;
}

.holdings-content {
  display: flex;
  gap: 16px;
}

.holdings-item {
  flex: 1;
  text-align: center;
  background: white;
  border-radius: 6px;
  padding: 8px;
  border: 1px solid #eee;
}

.holdings-label {
  display: block;
  font-size: 10px;
  color: #666;
  margin-bottom: 4px;
}

.holdings-value {
  display: block;
  font-size: 12px;
  font-weight: bold;
  color: #2c3e50;
}

/* K线类型选择和工具区域 */
.chart-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: #fff;
  padding: 12px 16px;
  border-bottom: 1px solid #e0e0e0;
  gap: 12px;
}

.k-type-tabs {
  display: flex;
  gap: 2px;
  background-color: #f0f0f0;
  border-radius: 6px;
  padding: 2px;
}

.k-type-tab {
  padding: 8px 16px;
  border: none;
  background-color: transparent;
  color: #666;
  cursor: pointer;
  font-size: 12px;
  border-radius: 4px;
  transition: all 0.3s ease;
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

.bs-toggle, .bs-clear {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  background-color: #fff;
  color: #666;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.3s ease;
  white-space: nowrap;
}

.bs-toggle:hover, .bs-clear:hover {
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

/* 指标选择区域样式 */
.indicators-selection {
  background-color: #ffffff;
  padding: 12px 16px;
  border-bottom: 1px solid #e0e0e0;
}

.indicator-row {
  display: flex;
  gap: 16px;
  align-items: center;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.indicator-row:last-child {
  margin-bottom: 0;
}

.indicator-group {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 120px;
}

.indicator-label {
  font-size: 12px;
  color: #666;
  white-space: nowrap;
  min-width: 32px;
}

.indicator-select {
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 12px;
  background-color: #fff;
  color: #333;
  cursor: pointer;
  outline: none;
  flex: 1;
}

.indicator-select:focus {
  border-color: #409eff;
}

.adjust-button {
  display: flex;
  align-items: center;
  background: none;
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 6px 8px;
  font-size: 12px;
  color: #666;
  cursor: pointer;
  transition: all 0.3s ease;
  white-space: nowrap;
}

.adjust-button:hover {
  background-color: #f5f5f5;
}

/* 自定义天数选择样式 */
.custom-days-container {
  display: flex;
  align-items: center;
}

.days-input {
  width: 60px;
  height: 32px;
  border: 1px solid #ddd;
  border-radius: 4px;
  padding: 0 8px;
  font-size: 12px;
  text-align: center;
}

.confirm-btn {
  padding: 6px 8px;
  background-color: #1a73e8;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  margin-left: 4px;
}

/* 图表区域 */
.chart-section {
  flex: 1;
  background-color: #fff;
  border-bottom: 1px solid #e0e0e0;
  overflow: hidden;
  position: relative;
  min-height: 300px;
}

.k-line-wrapper {
  width: 100%;
  height: 100%;
  position: relative;
}

.k-line-render-container {
  width: 100%;
  height: 100%;
}

/* BS标记容器和样式 */
.bs-markers-container {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  z-index: 10;
}

.bs-marker-dot {
  position: absolute;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1px solid #fff;
  box-shadow: 0 0 3px rgba(0,0,0,0.3);
  cursor: pointer;
  pointer-events: auto;
  z-index: 11;
  transition: transform 0.2s ease;
}

.bs-marker-dot:hover {
  transform: scale(1.2);
}

.bs-marker-dot.buy {
  background-color: #52c41a;
}

.bs-marker-dot.sell {
  background-color: #ff4d4f;
}

/* BS标记信息面板 */
.bs-info-panel {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 90%;
  max-width: 320px;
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
  font-size: 20px;
  color: #999;
  cursor: pointer;
  padding: 0;
  width: 24px;
  height: 24px;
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
  width: 60px;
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
  font-size: 12px;
}

.bs-delete-btn:disabled {
  background-color: #ccc;
  cursor: not-allowed;
}

.bs-delete-btn:hover:not(:disabled) {
  background-color: #d90520;
}

/* 交易确认对话框样式 */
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
  padding: 20px;
}

.trade-dialog {
  width: 100%;
  max-width: 400px;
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
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
}

.trade-info-label {
  font-size: 14px;
  color: #666;
  min-width: 80px;
}

.trade-info-value {
  font-size: 14px;
  color: #333;
  font-weight: 500;
  text-align: right;
  flex: 1;
}

/* 数量选择器样式 */
.quantity-selector {
  width: 100%;
}

.quantity-input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  margin-bottom: 8px;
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
  gap: 6px;
}

.quantity-btn {
  flex: 1;
  padding: 8px 6px;
  background: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.quantity-btn:hover {
  background: #0056b3;
}

.quantity-btn:active {
  transform: translateY(1px);
}

.trade-dialog-actions {
  display: flex;
  justify-content: flex-end;
  padding: 16px;
  border-top: 1px solid #eee;
  gap: 12px;
}

.trade-cancel-btn {
  padding: 10px 20px;
  background-color: #f0f0f0;
  color: #666;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
}

.trade-confirm-btn {
  padding: 10px 20px;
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

/* 加载状态指示器 */
.loading-indicator {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background-color: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 12px 20px;
  border-radius: 6px;
  font-size: 14px;
  z-index: 100;
}

/* 错误消息显示 */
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

/* 买入卖出操作区域样式 */
.trade-actions {
  background-color: #fff;
  padding: 16px;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.1);
  border-top: 1px solid #e0e0e0;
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
  min-height: 48px;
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

.sell-button:hover:not(:disabled),
.buy-button:hover {
  opacity: 0.9;
}

/* 响应式布局 - 手机端优化 */
@media screen and (max-width: 768px) {
  .top-navbar {
    padding: 8px 12px;
  }
  
  .stock-title {
    font-size: 14px;
  }
  
  .stock-name {
    margin-right: 6px;
  }
  
  .stock-code {
    font-size: 11px;
  }
  
  .price-section {
    padding: 12px;
  }
  
  .current-price {
    font-size: 20px;
  }
  
  .change-amount, .change-percent {
    font-size: 12px;
  }
  
  .holdings-section {
    padding: 8px;
  }
  
  .holdings-item {
    padding: 6px;
  }
  
  .holdings-label {
    font-size: 9px;
  }
  
  .holdings-value {
    font-size: 11px;
  }
  
  .chart-toolbar {
    padding: 8px 12px;
    flex-wrap: wrap;
    gap: 8px;
  }
  
  .k-type-tab {
    padding: 6px 12px;
    font-size: 11px;
  }
  
  .bs-toggle, .bs-clear {
    padding: 6px 8px;
    font-size: 11px;
  }
  
  .indicators-selection {
    padding: 8px 12px;
  }
  
  .indicator-row {
    gap: 8px;
    margin-bottom: 6px;
  }
  
  .indicator-group {
    min-width: 100px;
  }
  
  .indicator-label {
    font-size: 11px;
    min-width: 28px;
  }
  
  .indicator-select {
    padding: 4px 6px;
    font-size: 11px;
  }
  
  .days-input {
    width: 50px;
    height: 28px;
    font-size: 11px;
  }
  
  .confirm-btn {
    padding: 4px 6px;
    font-size: 11px;
  }
  
  .adjust-button {
    padding: 4px 6px;
    font-size: 11px;
  }
  
  .chart-section {
    min-height: 250px;
  }
  
  .bs-marker-dot {
    width: 6px;
    height: 6px;
  }
  
  .trade-actions {
    padding: 12px;
  }
  
  .sell-button,
  .buy-button {
    font-size: 14px;
    padding: 12px 0;
    min-height: 44px;
  }
}

/* 超小屏幕优化 */
@media screen and (max-width: 480px) {
  .price-main {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
  }
  
  .holdings-content {
    flex-direction: column;
    gap: 6px;
  }
  
  .holdings-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    text-align: left;
  }
  
  .holdings-label {
    margin-bottom: 0;
  }
  
  .chart-toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  
  .k-type-tabs {
    justify-content: center;
  }
  
  .bs-controls {
    justify-content: center;
  }
  
  .indicator-row {
    flex-direction: column;
    align-items: stretch;
  }
  
  .indicator-group {
    min-width: auto;
  }
  
  .custom-days-container {
    justify-content: space-between;
  }
}

/* 平板和桌面端增强 */
@media screen and (min-width: 769px) {
  .kline-page {
    max-width: 1200px;
    margin: 0 auto;
  }
  
  .price-section {
    flex-direction: row;
    align-items: flex-start;
    gap: 20px;
  }
  
  .price-main {
    flex: 1;
  }
  
  .holdings-section {
    flex: 0 0 200px;
  }
  
  .chart-section {
    min-height: 500px;
  }
  
  .bs-info-panel {
    position: absolute;
    top: 20px;
    right: 20px;
    transform: none;
    left: auto;
    max-width: 280px;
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
  x?: number
  y?: number
}

// ======= 响应式数据 =======
// 从URL参数中获取股票信息
const route = useRoute()
const router = useRouter()
const code: string = route.query.code as string || '002402'
const name: string = route.query.name as string || ''

// 加载状态管理
const isLoading = ref(false)
const errorMessage = ref('')

// 买入卖出相关数据
const buyPrice = ref('')
const sellPrice = ref('')
const balance = ref('100000.00') // 模拟剩余余额
const buyQuantity = ref(0) // 可买入股数
const sellQuantity = ref(0) // 可卖出股数
const userTradeQuantity = ref(0) // 用户选择的交易股数
const remainingBalance = ref('') // 交易后剩余资金
const showTradeConfirm = ref(false) // 交易确认对话框显示状态
const tradeType = ref<'buy' | 'sell'>('buy') // 交易类型：买入或卖出

// 持仓相关数据
const holdings = ref(0) // 当前持仓股数
const averageCost = ref(0) // 平均成本

// BS标记相关状态
const showBSMarkers = ref(true)
const bsMarkers = ref<BSMarker[]>([])
const selectedBSMarker = ref<BSMarker | null>(null)

// 计算是否有可清除的BS标记
const canClearBSMarkers = computed(() => {
  return bsMarkers.value.length > 0
})

// 图表配置参数
const currentKType = ref('daily')
const selectedMainIndicator = ref('MA')
const selectedSubIndicator = ref('VOL')
const adjustType = ref('qfq')
const daysRange = ref(30)
const customDays = ref<number>(30)
const useCustomDays = ref<boolean>(false)

// 当前选中的K线数据
const currentKlineData = ref({
  date: '',
  open: '',
  high: '',
  low: '',
  close: '',
  volume: ''
})

// 数据缓存，用于不同K线类型间的数据转换
const dataCache = ref<Record<string, ChartData[]>>({
  daily: [],
  weekly: [],
  monthly: []
})

// 基础价格，用于保持不同K线类型之间的价格连续性
const basePrice = ref(100 + Math.random() * 50)

// 价格数据响应式对象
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

// 指标配置
const mainIndicators = ['MA', 'EMA', 'BOLL', 'SAR']
const subIndicators = ['VOL', 'MACD', 'KDJ', 'RSI']

// 当前活动的主图和副图指标
const activeMainIndicator = ref('MA')
const activeSubIndicator = ref('VOL')

// K线类型选项
const kTypes = [
  { label: '日K', value: 'daily' },
  { label: '周K', value: 'weekly' },
  { label: '月K', value: 'monthly' },
]

// 图表实例和面板ID
let chart: any = null
let chartData: ChartData[] = []

// ======= 监听器 =======
// 监听K线类型变化，自动刷新K线图
watch(currentKType, (newType) => {
  // 根据K线类型调整默认天数范围
  if (newType === 'daily') daysRange.value = 30
  else if (newType === 'weekly') daysRange.value = 52
  else if (newType === 'monthly') daysRange.value = 12
  
  useCustomDays.value = false; // 切换周期时重置为默认天数
  handleQuery()
})

// 确认自定义天数
const confirmCustomDays = async () => {
  if (customDays.value >= 1 && customDays.value <= 3650) {
    useCustomDays.value = true;
    daysRange.value = customDays.value;
    handleQuery();
  } else {
    alert('请输入1-3650之间的天数');
  }
}

// 监听日期范围变化
watch(daysRange, () => {
  handleQuery()
})

// 监听除权类型变化，自动刷新K线图
watch(adjustType, () => {
  handleQuery()
})

// 监听BS标记显示状态变化
watch(showBSMarkers, (newValue) => {
  updateBSMarkersPosition()
})

// ======= 工具函数 =======
// 格式化成交量
const formatVolume = (volume: number): string => {
  if (volume >= 100000000) {
    return (volume / 100000000).toFixed(2) + '亿'
  } else if (volume >= 10000) {
    return (volume / 10000).toFixed(2) + '万'
  }
  return volume.toString()
}

// 格式化金额
const formatAmount = (amount: number): string => {
  if (amount >= 100000000) {
    return (amount / 100000000).toFixed(2) + '亿元'
  } else if (amount >= 10000) {
    return (amount / 10000).toFixed(2) + '万元'
  }
  return amount.toFixed(2) + '元'
}

// 计算日期范围
const calculateDateRange = () => {
  const end = new Date()
  const start = new Date()
  start.setDate(end.getDate() - daysRange.value)
  
  return {
    startDate: start.toISOString().split('T')[0].replace(/-/g, ''),
    endDate: end.toISOString().split('T')[0].replace(/-/g, '')
  }
}

// 生成模拟K线数据
const generateMockKlineData = (days: number, kType: string): ChartData[] => {
  const data: ChartData[] = []
  const now = new Date()
  let currentPrice = basePrice.value
  
  // 根据K线类型确定日期间隔和波动范围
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

// ======= BS标记相关函数 =======
// 切换BS标记显示
const toggleBSMarkers = () => {
  showBSMarkers.value = !showBSMarkers.value
}

// 清空所有BS标记
const clearBSMarkers = () => {
  bsMarkers.value = []
  selectedBSMarker.value = null
}

// 删除单个BS标记
const deleteBSMarker = (id: string) => {
  bsMarkers.value = bsMarkers.value.filter(m => m.id !== id)
  selectedBSMarker.value = null
}

// 选择BS标记
const selectBSMarker = (marker: BSMarker) => {
  selectedBSMarker.value = marker
}

// 获取BS标记样式位置
const getBSMarkerStyle = (marker: BSMarker) => {
  if (!chart || !chartData.length) {
    return { display: 'none' }
  }
  
  try {
    // 获取图表容器尺寸
    const chartContainer = document.getElementById('k-line-chart')
    if (!chartContainer) return { display: 'none' }
    
    const containerRect = chartContainer.getBoundingClientRect()
    
    // 获取可见数据范围
    const visibleRange = chart.getVisibleRange ? chart.getVisibleRange() : null
    if (!visibleRange) return { display: 'none' }
    
    // 计算时间位置
    const dataIndex = chartData.findIndex(d => Math.abs(d.timestamp - marker.timestamp) < 86400000) // 1天误差
    if (dataIndex === -1) return { display: 'none' }
    
    // 检查是否在可见范围内
    if (dataIndex < visibleRange.startIndex || dataIndex > visibleRange.endIndex) {
      return { display: 'none' }
    }
    
    // 计算相对位置
    const visibleDataCount = visibleRange.endIndex - visibleRange.startIndex
    const relativeIndex = dataIndex - visibleRange.startIndex
    const xRatio = relativeIndex / visibleDataCount
    
    // 计算价格位置
    const visibleData = chartData.slice(visibleRange.startIndex, visibleRange.endIndex + 1)
    const minPrice = Math.min(...visibleData.map(d => d.low))
    const maxPrice = Math.max(...visibleData.map(d => d.high))
    const priceRange = maxPrice - minPrice
    
    if (priceRange === 0) return { display: 'none' }
    
    const yRatio = 1 - (marker.price - minPrice) / priceRange
    
    // 考虑图表内边距
    const padding = 20
    const x = padding + (containerRect.width - 2 * padding) * xRatio
    const y = padding + (containerRect.height - 2 * padding) * yRatio
    
    return {
      left: `${x}px`,
      top: `${y}px`,
      display: 'block'
    }
  } catch (error) {
    console.warn('计算BS标记位置失败:', error)
    return { display: 'none' }
  }
}

// 更新BS标记位置
const updateBSMarkersPosition = () => {
  // 标记位置会通过getBSMarkerStyle自动更新
  // 这里可以添加额外的位置更新逻辑
}

// ======= 图表操作函数 =======
// 返回上一页
const goBack = () => {
  router.back()
}

// 设置K线类型
const setCurrentKType = (type: string) => {
  currentKType.value = type
}

// 切换除权类型
const toggleAdjustType = () => {
  adjustType.value = adjustType.value === 'qfq' ? 'none' : 'qfq'
}

// 买入处理函数
const handleBuy = () => {
  try {
    // 设置交易类型为买入
    tradeType.value = 'buy'
    
    // 检查当前价格
    if (!priceData.value || !priceData.value.currentPrice) {
      showError('无法获取当前价格')
      return
    }
    
    const currentPrice = parseFloat(priceData.value.currentPrice)
    const currentBalance = parseFloat(balance.value)
    
    // 计算最大可买入股数（股票交易通常以100股为一手）
    const maxQuantity = Math.floor(currentBalance / currentPrice / 100) * 100
    if (maxQuantity <= 0) {
      showError('余额不足')
      return
    }
    
    // 设置最大可买入数量和用户默认选择数量
    buyQuantity.value = maxQuantity
    userTradeQuantity.value = Math.min(100, maxQuantity) // 默认选择100股或最大数量
    
    // 计算成本和剩余余额
    const cost = userTradeQuantity.value * currentPrice
    const remaining = currentBalance - cost
    
    // 设置价格和余额信息
    buyPrice.value = currentPrice.toFixed(2)
    remainingBalance.value = remaining.toFixed(2)
    
    // 显示交易确认对话框
    showTradeConfirm.value = true
  } catch (error) {
    console.error('处理买入时出错:', error)
    showError('操作失败，请重试')
  }
}

// 卖出处理函数
const handleSell = () => {
  try {
    // 设置交易类型为卖出
    tradeType.value = 'sell'
    
    if (holdings.value <= 0) {
      showError('没有持仓可卖出')
      return
    }
    
    // 检查当前价格
    if (!priceData.value || !priceData.value.currentPrice) {
      showError('无法获取当前价格')
      return
    }
    
    const currentPrice = parseFloat(priceData.value.currentPrice)
    
    // 设置可卖出数量（当前持仓，100股的倍数）
    const maxQuantity = Math.floor(holdings.value / 100) * 100
    sellQuantity.value = maxQuantity
    userTradeQuantity.value = Math.min(100, maxQuantity) // 默认选择100股或最大数量
    
    // 计算收益和剩余余额
    const proceeds = userTradeQuantity.value * currentPrice
    const remaining = parseFloat(balance.value) + proceeds
    
    // 设置价格和余额信息
    sellPrice.value = currentPrice.toFixed(2)
    remainingBalance.value = remaining.toFixed(2)
    
    // 显示交易确认对话框
    showTradeConfirm.value = true
  } catch (error) {
    console.error('处理卖出时出错:', error)
    showError('操作失败，请重试')
  }
}

// 更新交易数量变化时的成本和余额
const updateTradeQuantity = (quantity: number) => {
  // 确保数量为100的倍数且不超过最大可交易数量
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

// 确认交易
const confirmTrade = () => {
  if (userTradeQuantity.value <= 0) {
    showError(`请选择${tradeType.value === 'buy' ? '买入' : '卖出'}数量`)
    return
  }
  
  try {
    // 获取当前股价
    const currentPriceValue = parseFloat(priceData.value.currentPrice) || basePrice.value
    const timestamp = Date.now()
    const date = new Date().toISOString().split('T')[0]
    
    if (tradeType.value === 'buy') {
      // 买入操作
      // 更新余额
      balance.value = remainingBalance.value
      
      // 更新持仓信息
      const totalCost = holdings.value * averageCost.value + userTradeQuantity.value * currentPriceValue
      holdings.value += userTradeQuantity.value
      averageCost.value = totalCost / holdings.value
      
      // 添加买入BS标记
      const buyMarker: BSMarker = {
        id: `buy_${timestamp}`,
        type: 'buy',
        price: currentPriceValue,
        timestamp,
        date,
        reason: `手动买入 ${userTradeQuantity.value} 股`
      }
      
      bsMarkers.value.push(buyMarker)
    } else {
      // 卖出操作
      // 更新余额
      balance.value = remainingBalance.value
      
      // 更新持仓信息
      holdings.value -= userTradeQuantity.value
      
      // 添加卖出BS标记
      const sellMarker: BSMarker = {
        id: `sell_${timestamp}`,
        type: 'sell',
        price: currentPriceValue,
        timestamp,
        date,
        reason: `手动卖出 ${userTradeQuantity.value} 股`
      }
      
      bsMarkers.value.push(sellMarker)
    }
    
    // 隐藏对话框并显示成功提示
    showTradeConfirm.value = false
    alert(`${tradeType.value === 'buy' ? '买入' : '卖出'}成功，已记录交易并添加BS标记`)
    
  } catch (error) {
    console.error(`确认${tradeType.value === 'buy' ? '买入' : '卖出'}时出错:`, error)
    showError('操作失败，请重试')
  }
}

// 取消交易
const cancelBuy = () => {
  showTradeConfirm.value = false
}

// 主图指标下拉选择事件处理
const onMainIndicatorChange = () => {
  if (!chart) {
    showError('图表未初始化，请稍后再试')
    return
  }
  
  try {
    // 保存当前活动的副图指标
    const activeSubIndicatorBackup = activeSubIndicator.value
    
    // 移除当前活动的主图指标
    if (activeMainIndicator.value) {
      try {
        chart.removeIndicator(activeMainIndicator.value)
      } catch (e) {
        console.log(`指标 ${activeMainIndicator.value} 不存在，无需移除`)
      }
    }
    
    // 添加新的主图指标
    if (selectedMainIndicator.value) {
      chart.createIndicator(selectedMainIndicator.value, false, { id: 'candle_pane' })
      activeMainIndicator.value = selectedMainIndicator.value
    } else {
      // 如果选择无指标，清空当前活动指标
      activeMainIndicator.value = ''
    }
    
    // 重新添加副图指标，保持副图显示
    if (activeSubIndicatorBackup && selectedSubIndicator.value === activeSubIndicatorBackup) {
      // 为不同指标指定不同的面板ID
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

// 副图指标下拉选择事件处理
const onSubIndicatorChange = () => {
  if (!chart) {
    showError('图表未初始化，请稍后再试')
    return
  }
  
  try {
    // 移除当前活动的副图指标
    if (activeSubIndicator.value) {
      try {
        chart.removeIndicator(activeSubIndicator.value)
      } catch (e) {
        console.log(`指标 ${activeSubIndicator.value} 不存在，无需移除`)
      }
    }
    
    // 添加新的副图指标
    if (selectedSubIndicator.value) {
      // 为不同指标指定不同的面板ID
      let paneId = 'sub_pane'
      if (selectedSubIndicator.value === 'VOL') paneId = 'vol_pane'
      else if (selectedSubIndicator.value === 'MACD') paneId = 'macd_pane'
      else if (selectedSubIndicator.value === 'KDJ') paneId = 'kdj_pane'
      else if (selectedSubIndicator.value === 'RSI') paneId = 'rsi_pane'
      
      chart.createIndicator(selectedSubIndicator.value, false, { id: paneId })
      activeSubIndicator.value = selectedSubIndicator.value
    } else {
      // 如果选择无指标，清空当前活动指标
      activeSubIndicator.value = ''
    }
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error)
    showError(`设置副图指标失败: ${errorMsg}`)
  }
}

// 显示错误信息
const showError = (message: string) => {
  errorMessage.value = message
  setTimeout(() => {
    errorMessage.value = ''
  }, 3000)
}

// 数据格式转换函数
const convertApiDataToChartData = (apiData: any): ChartData[] => {
  if (!apiData || typeof apiData !== 'object') {
    return []
  }
  
  // 尝试从不同可能的字段获取数据数组
  const dataArray = apiData.data || apiData.items || apiData.kline || [];
  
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

// 更新价格信息
const updatePriceInfo = (data: ChartData[]) => {
  if (!data || data.length === 0) return
  
  chartData = data
  const latestData = data[data.length - 1]
  const previousData = data.length > 1 ? data[data.length - 2] : latestData
  
  // 计算涨跌幅
  const isUp = latestData.close >= previousData.close
  const changeAmount = (latestData.close - previousData.close).toFixed(2)
  const changePercent = ((latestData.close - previousData.close) / previousData.close * 100).toFixed(2) + '%'
  
  // 计算成交额
  const totalAmount = data.reduce((sum, item) => sum + (item.turnover || 0), 0)
  const avgAmount = totalAmount / data.length
  const volumeRatio = avgAmount > 0 ? (latestData.turnover || 0) / avgAmount : 0
  
  // 更新价格数据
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

// 查询K线数据
const handleQuery = async () => {
  try {
    if (!chart) return
    
    isLoading.value = true
    errorMessage.value = ''
    
    const stockCode = code || '000001'
    const klineType = currentKType.value
    const adjust = adjustType.value
    
    // 计算日期范围
    const dateRange = calculateDateRange()
    
    let data: ChartData[] = []
    const cacheKey = `${stockCode}_${klineType}_${adjust}`
    
    // 检查是否有缓存数据
    if (dataCache.value[cacheKey]) {
      console.log('使用缓存数据')
      data = dataCache.value[cacheKey]
    } else {
      try {
        // 调用真实API获取K线数据
        const response = await getKlineData(
          stockCode, 
          klineType, 
          dateRange.startDate, 
          dateRange.endDate, 
          adjust,
          15000 // 设置15秒超时
        )
        
        if (response?.data?.length > 0) {
          data = convertApiDataToChartData(response.data)
          dataCache.value[cacheKey] = data
        } else {
          console.warn('未获取到有效的K线数据，使用模拟数据')
          // 生成并缓存模拟数据
          data = generateMockKlineData(daysRange.value, klineType)
          dataCache.value[cacheKey] = data
        }
      } catch (apiError) {
        console.error('获取K线数据失败:', apiError)
        console.warn('API调用失败，使用模拟数据作为后备方案')
        // 生成并缓存模拟数据
        data = generateMockKlineData(daysRange.value, klineType)
        dataCache.value[cacheKey] = data
      }
    }
    
    // 应用数据到图表
    if (data.length > 0) {
      chart.applyNewData(data)
      updatePriceInfo(data)
      
      // 添加图表事件监听器
      if (chart && typeof chart.subscribeAction === 'function') {
        chart.subscribeAction('onScroll', () => {
          updateBSMarkersPosition()
        })
        
        chart.subscribeAction('onZoom', () => {
          updateBSMarkersPosition()
        })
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

// 初始化图表
const initChart = () => {
  return init('k-line-chart', {
    layout: [
      // 主图面板 - 蜡烛图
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
      // 预定义副图面板
      {
        id: 'vol_pane',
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

// 处理窗口尺寸变化
const resizeChart = () => {
  if (chart && typeof chart.resize === 'function') {
    chart.resize()
    updateBSMarkersPosition()
  }
}

// 自定义图表样式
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

// ======= 生命周期钩子 =======
onMounted(() => {
  try {
    isLoading.value = true
    // 初始化图表
    chart = initChart()
    chart.setStyles('customTheme')
    
    // 设置默认指标
    chart.createIndicator('MA', false, { id: 'candle_pane' })
    chart.createIndicator('VOL', false, { id: 'vol_pane' })
    
    // 加载K线数据
    handleQuery()
    
    // 添加窗口尺寸变化事件监听器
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