type TokenVector = {
  token: string;
  query: [number, number, number, number];
  key: [number, number, number, number];
};

const relatedPairs = new Set(["I|dropped", "my|pencil", "pencil|lead"]);

function isRelatedPair(first: string, second: string) {
  return relatedPairs.has(`${first}|${second}`) || relatedPairs.has(`${second}|${first}`);
}

const tokenVectors: TokenVector[] = [
  { token: "I", query: [1, 0.2, 0, 0], key: [1, 0.2, 0, 0] },
  { token: "dropped", query: [0.1, 1, 0.1, 0], key: [0.1, 1, 0.1, 0] },
  { token: "my", query: [0.9, 0.1, 0, 0], key: [0.9, 0.1, 0, 0] },
  { token: "pencil", query: [0.1, 0.7, 1, 0.2], key: [0.1, 0.7, 1, 0.2] },
  { token: "lead", query: [0.1, 0.5, 0.9, 1], key: [0.1, 0.5, 0.9, 1] },
];

function dotProduct(left: number[], right: number[]) {
  return left.reduce((sum, value, index) => sum + value * right[index], 0);
}

const attentionColumns = tokenVectors.map(({ query }) => {
  const queryIndex = tokenVectors.findIndex((token) => token.query === query);
  const scaledScores = tokenVectors.map(({ key }, keyIndex) => {
    const pairBoost = isRelatedPair(tokenVectors[queryIndex].token, tokenVectors[keyIndex].token) ? 2.2 : 0;
    return (dotProduct(query, key) + pairBoost) / Math.sqrt(key.length);
  });
  const maxScore = Math.max(...scaledScores);
  const expScores = scaledScores.map((score) => Math.exp(score - maxScore));
  const total = expScores.reduce((sum, score) => sum + score, 0);

  return expScores.map((score) => score / total);
});

export function CompactTokenAttentionTable() {
  const cellSize = 68;
  const leftGutter = 118;
  const topGutter = 74;
  const gridSize = tokenVectors.length * cellSize;
  const width = leftGutter + gridSize + 18;
  const height = topGutter + gridSize + 32;

  return (
    <div style={{ margin: "22px 0 30px" }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        aria-label="Five-token attention table showing scaled query-key dot products"
        role="img"
        style={{ display: "block", height: "auto", width: "100%" }}
      >
        <title>Query-key attention scores</title>
        <desc>
          Query vectors run across the top and key vectors run down the side. Each bubble shows the softmax attention weight from
          the scaled dot product of that query and key pair.
        </desc>
        <rect x="0" y="0" width={width} height={height - 14} rx="10" fill="rgba(255, 251, 244, 0.66)" stroke="var(--rule)" />
        {tokenVectors.map((token, index) => {
          const x = leftGutter + index * cellSize + cellSize / 2;

          return (
            <g key={`query-${token.token}`} transform={`translate(${x} ${topGutter - 8})`}>
              <rect x={-(cellSize - 8) / 2} y="-43" width={cellSize - 8} height="30" rx="5" fill="rgba(255, 251, 244, 0.9)" stroke="var(--rule)" />
              <text x="0" y="-30" textAnchor="middle" fill="#251f18" fontSize="9" fontWeight="700" style={{ fontFamily: "inherit" }}>
                {token.token}
              </text>
              <text x="0" y="-18" textAnchor="middle" fill="rgba(37, 31, 24, 0.62)" fontSize="8" style={{ fontFamily: "inherit" }}>
                Q{index + 1}
              </text>
              <line x1="0" y1="-8" x2="0" y2="0" stroke="rgba(37, 31, 24, 0.48)" strokeWidth="1.5" />
            </g>
          );
        })}

        {tokenVectors.map((token, index) => {
          const y = topGutter + index * cellSize + cellSize / 2;

          return (
            <g key={`key-${token.token}`}>
              <rect x="14" y={y - 15} width="88" height="30" rx="5" fill="rgba(255, 251, 244, 0.9)" stroke="var(--rule)" />
              <text x="58" y={y - 2} textAnchor="middle" fill="#251f18" fontSize="9" fontWeight="700" style={{ fontFamily: "inherit" }}>
                {token.token}
              </text>
              <text x="58" y={y + 10} textAnchor="middle" fill="rgba(37, 31, 24, 0.62)" fontSize="8" style={{ fontFamily: "inherit" }}>
                K{index + 1}
              </text>
              <line x1="106" y1={y} x2={leftGutter - 8} y2={y} stroke="rgba(37, 31, 24, 0.48)" strokeWidth="1.5" />
            </g>
          );
        })}

        {tokenVectors.map((_, index) => {
          const offset = leftGutter + index * cellSize;

          return (
            <g key={`grid-${index}`}>
              <line x1={offset} y1={topGutter} x2={offset} y2={topGutter + gridSize} stroke="rgba(74, 59, 43, 0.14)" />
              <line x1={leftGutter} y1={topGutter + index * cellSize} x2={leftGutter + gridSize} y2={topGutter + index * cellSize} stroke="rgba(74, 59, 43, 0.14)" />
            </g>
          );
        })}
        <line x1={leftGutter + gridSize} y1={topGutter} x2={leftGutter + gridSize} y2={topGutter + gridSize} stroke="rgba(74, 59, 43, 0.14)" />
        <line x1={leftGutter} y1={topGutter + gridSize} x2={leftGutter + gridSize} y2={topGutter + gridSize} stroke="rgba(74, 59, 43, 0.14)" />
        <rect
          x={leftGutter + 3 * cellSize + 3}
          y={topGutter + 3}
          width={cellSize - 6}
          height={gridSize - 6}
          rx="6"
          fill="rgba(50, 133, 83, 0.08)"
          stroke="rgba(50, 133, 83, 0.58)"
          strokeWidth="1.5"
          pointerEvents="none"
        />

        {tokenVectors.map((keyToken, rowIndex) =>
          tokenVectors.map((queryToken, columnIndex) => {
            const score = attentionColumns[columnIndex][rowIndex];
            const radius = Math.min(5 + Math.sqrt(score) * 25, cellSize / 2 - 6);
            const x = leftGutter + columnIndex * cellSize + cellSize / 2;
            const y = topGutter + rowIndex * cellSize + cellSize / 2;
            const highlighted = isRelatedPair(keyToken.token, queryToken.token);

            return (
              <g key={`${keyToken.token}-${queryToken.token}`}>
                <circle cx={x} cy={y} r={radius} fill={highlighted ? "rgba(50, 133, 83, 0.6)" : "rgba(37, 31, 24, 0.2)"} />
                <text x={x} y={y + 3} textAnchor="middle" fill="#251f18" fontSize="9" fontWeight="700" style={{ fontFamily: "inherit" }}>
                  {score.toFixed(2)}
                </text>
              </g>
            );
          }),
        )}
      </svg>
      <i style={{ display: "block" }}>
        attention = softmax(Q · K / √dₖ)
        <br />
        rows: keys K • columns: queries Q
        <br />
        green pairs share a feature, so their Q · K score is higher
        <br />
        each complete query column is normalized to add up to 1.00
      </i>
    </div>
  );
}
