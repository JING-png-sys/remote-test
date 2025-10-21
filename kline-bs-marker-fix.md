# K线BS标记修复说明

## 问题
1. 买入卖出BS标记时间不对
2. 买入应该是红色，卖出应该是绿色（符合中国股票软件习惯）

## 修复方案

### 修改1: 修复BS标记时间问题

**位置**: `confirmTrade` 函数

**原代码**:
```javascript
const confirmTrade = () => {
  if (userTradeQuantity.value <= 0) {
    showError(`请选择${tradeType.value === 'buy' ? '买入' : '卖出'}数量`)
    return
  }
  
  try {
    const currentPriceValue = parseFloat(priceData.value.currentPrice) || basePrice.value
    const timestamp = Date.now()  // ❌ 使用当前时间，不匹配K线数据
    const date = new Date().toISOString().split('T')[0]
    
    // ... 其余代码
```

**修改后**:
```javascript
const confirmTrade = () => {
  if (userTradeQuantity.value <= 0) {
    showError(`请选择${tradeType.value === 'buy' ? '买入' : '卖出'}数量`)
    return
  }
  
  try {
    const currentPriceValue = parseFloat(priceData.value.currentPrice) || basePrice.value
    
    // ✅ 获取最新K线数据的时间戳
    let timestamp = Date.now()
    const cacheKey = `${code}_${currentKType.value}_${adjustType.value}`
    if (dataCache.value[cacheKey] && dataCache.value[cacheKey].length > 0) {
      const latestData = dataCache.value[cacheKey][dataCache.value[cacheKey].length - 1]
      timestamp = latestData.timestamp
    }
    
    const date = new Date(timestamp).toISOString().split('T')[0]
    
    // ... 其余代码
```

---

### 修改2: 修复BS标记颜色（买入红色，卖出绿色）

**位置**: `renderBSMarkers` 函数

**原代码**:
```javascript
const overlayId = chart.createOverlay({
  name: 'simpleAnnotation',
  points: [{
    timestamp: marker.timestamp,
    value: marker.price
  }],
  styles: {
    point: {
      color: marker.type === 'buy' ? '#27f307' : '#f30625',  // ❌ 买入绿色，卖出红色
      borderColor: '#fff',
      borderSize: 2,
      radius: 6,
      activeColor: marker.type === 'buy' ? '#1fa005' : '#c10519',
      activeBorderColor: '#fff',
      activeBorderSize: 3,
      activeRadius: 8
    }
  },
  // ... 其余代码
```

**修改后**:
```javascript
const overlayId = chart.createOverlay({
  name: 'simpleAnnotation',
  points: [{
    timestamp: marker.timestamp,
    value: marker.price
  }],
  styles: {
    point: {
      color: marker.type === 'buy' ? '#f30625' : '#27f307',  // ✅ 买入红色，卖出绿色
      borderColor: '#fff',
      borderSize: 2,
      radius: 6,
      activeColor: marker.type === 'buy' ? '#c10519' : '#1fa005',
      activeBorderColor: '#fff',
      activeBorderSize: 3,
      activeRadius: 8
    }
  },
  // ... 其余代码
```

---

### 修改3: 修复BS信息面板颜色

**位置**: CSS样式部分

**原代码**:
```css
.bs-info-value.buy {
  color: #27f307;  /* ❌ 买入绿色 */
  font-weight: 500;
}
.bs-info-value.sell {
  color: #f30625;  /* ❌ 卖出红色 */
  font-weight: 500;
}
```

**修改后**:
```css
.bs-info-value.buy {
  color: #f30625;  /* ✅ 买入红色 */
  font-weight: 500;
}
.bs-info-value.sell {
  color: #27f307;  /* ✅ 卖出绿色 */
  font-weight: 500;
}
```

---

## 修改总结

1. **时间修复**: 从K线数据缓存中获取最新数据的timestamp，确保BS标记显示在正确的K线位置
2. **颜色修复**: 
   - 买入标记：红色 `#f30625`（激活态 `#c10519`）
   - 卖出标记：绿色 `#27f307`（激活态 `#1fa005`）
3. 符合中国股票软件习惯（买入看涨用红色，卖出看跌用绿色）

## 应用修改

请在您的Vue组件文件中应用以上三处修改即可。
