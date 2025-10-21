// ========================================
// K线BS标记修复 - 完整代码片段
// ========================================

// ====== 代码片段 1: confirmTrade 函数（完整版）======
const confirmTrade = () => {
  if (userTradeQuantity.value <= 0) {
    showError(`请选择${tradeType.value === 'buy' ? '买入' : '卖出'}数量`)
    return
  }
  
  try {
    const currentPriceValue = parseFloat(priceData.value.currentPrice) || basePrice.value
    
    // 【修改】获取最新K线数据的时间戳，确保BS标记显示在正确位置
    let timestamp = Date.now()
    const cacheKey = `${code}_${currentKType.value}_${adjustType.value}`
    if (dataCache.value[cacheKey] && dataCache.value[cacheKey].length > 0) {
      const latestData = dataCache.value[cacheKey][dataCache.value[cacheKey].length - 1]
      timestamp = latestData.timestamp
    }
    
    const date = new Date(timestamp).toISOString().split('T')[0]
    
    if (tradeType.value === 'buy') {
      balance.value = remainingBalance.value
      
      const totalCost = holdings.value * averageCost.value + userTradeQuantity.value * currentPriceValue
      holdings.value += userTradeQuantity.value
      averageCost.value = totalCost / holdings.value
      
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
      balance.value = remainingBalance.value
      holdings.value -= userTradeQuantity.value
      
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

// ====== 代码片段 2: renderBSMarkers 函数（完整版）======
const renderBSMarkers = () => {
  if (!chart || !bsMarkers.value.length) return
  
  try {
    // 先清除现有标记
    removeAllBSMarkers()
    
    // 渲染每个BS标记
    bsMarkers.value.forEach(marker => {
      try {
        // 使用klinecharts的createOverlay方法创建标记
        // 【修改】买入用红色(看涨)，卖出用绿色(看跌)，符合中国股票软件习惯
        const overlayId = chart.createOverlay({
          name: 'simpleAnnotation',
          points: [{
            timestamp: marker.timestamp,
            value: marker.price
          }],
          styles: {
            point: {
              color: marker.type === 'buy' ? '#f30625' : '#27f307',
              borderColor: '#fff',
              borderSize: 2,
              radius: 6,
              activeColor: marker.type === 'buy' ? '#c10519' : '#1fa005',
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

// ====== 代码片段 3: CSS 样式（完整版）======
/*
将以下CSS替换到你的 <style scoped> 中：

.bs-info-value.buy {
  color: #f30625;
  font-weight: 500;
}
.bs-info-value.sell {
  color: #27f307;
  font-weight: 500;
}
*/
