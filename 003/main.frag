precision mediump float;

// ===========================================
// varying 変数: 頂点シェーダーから受け取る
// 各頂点ごとに「異なる」値（attribute由来）
// ===========================================
varying vec4 vColor;

// ===========================================
// uniform 変数: JavaScript から受け取る
// すべての頂点・ピクセルで「同じ」値
// ===========================================
uniform float redBoost;    // 赤の追加量
uniform float greenBoost;  // 緑の追加量
uniform float blueBoost;   // 青の追加量

void main() {
  // vColor は attribute 由来 → 各点で異なる色
  // redBoost 等は uniform → 全点で同じ値が加算される

  // 元の色に uniform の値を加算
  vec4 finalColor = vColor;
  finalColor.r = finalColor.r + redBoost;    // 赤を加算
  finalColor.g = finalColor.g + greenBoost;  // 緑を加算
  finalColor.b = finalColor.b + blueBoost;   // 青を加算

  // 色の値を 0.0〜1.0 の範囲に収める
  finalColor = clamp(finalColor, 0.0, 1.0);

  gl_FragColor = finalColor;
}
