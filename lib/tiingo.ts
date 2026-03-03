export async function fetchTiingoData(
  tickers: string[],
  startDate: string,
  endDate: string,
  apiKey: string
) {
  const allData: { [ticker: string]: { date: string; adjClose: number }[] } = {};
  
  for (const ticker of tickers) {
    const url = `/api/tiingo?ticker=${ticker}&startDate=${startDate}&endDate=${endDate}&token=${apiKey}`;
    const response = await fetch(url);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Failed to fetch data for ${ticker}: ${response.statusText}`);
    }
    const data = await response.json();
    allData[ticker] = data.map((d: any) => ({
      date: d.date.split('T')[0],
      adjClose: d.adjClose
    }));
  }

  // Align dates
  const datesSet = new Set<string>();
  for (const ticker of tickers) {
    allData[ticker].forEach(d => datesSet.add(d.date));
  }
  const sortedDates = Array.from(datesSet).sort();
  
  const priceMatrix: number[][] = [];
  for (const ticker of tickers) {
    const prices: number[] = [];
    let lastPrice = allData[ticker].length > 0 ? allData[ticker][0].adjClose : 0;
    
    for (const date of sortedDates) {
      const dayData = allData[ticker].find(d => d.date === date);
      if (dayData) {
        lastPrice = dayData.adjClose;
      }
      prices.push(lastPrice);
    }
    priceMatrix.push(prices);
  }

  return { dates: sortedDates, priceMatrix };
}
