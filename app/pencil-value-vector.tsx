import { BlockMath } from "react-katex";

export function PencilValueVector() {
  return (
    <div style={{ margin: "18px 0 28px", maxWidth: "100%", overflowX: "auto" }}>
      <BlockMath
        math={String.raw`
\overset{\text{I}}{0.09\begin{bmatrix}0.20\\0.80\\0.10\\0.40\end{bmatrix}}
+ \overset{\text{dropped}}{0.12\begin{bmatrix}0.70\\0.10\\0.60\\0.30\end{bmatrix}}
+ \overset{\text{my}}{0.29\begin{bmatrix}0.30\\0.20\\0.90\\0.10\end{bmatrix}}
+ \overset{\text{pencil}}{0.10\begin{bmatrix}0.80\\0.40\\0.70\\0.20\end{bmatrix}}
+ \overset{\text{lead}}{0.40\begin{bmatrix}0.60\\0.90\\0.50\\1.00\end{bmatrix}}
= \mathbf{Z}_{\text{pencil}} = \begin{bmatrix}0.509\\0.542\\0.612\\0.521\end{bmatrix}
`}
      />
    </div>
  );
}
