
/** ===========================================================================
 * 頂点の１つ１つに対して紐づく「その頂点固有の値」が attribute であるのに対し、
 * 「すべての頂点に一様に作用する汎用的な値」は uniform 変数として扱います。
 * attribute 変数とは異なり、バッファを作ってバインドするといった手順は必要あり
 * ません。ただし、ロケーションの取得など必要となる手続きの一部には似ている部分
 * もあり、このあたりは面倒ですがしっかりと準備してやる必要があります。
 * ※サンプルでは ShaderProgram クラスが内部でロケーション取得などを行っています
 * uniform 変数は一種のグローバルな定数のようなもので、すべての頂点、すべてのフ
 * ラグメントが同じ値を受け取ります。attribute 変数との違いに注意しながら、その
 * 動作を確認しましょう。
 * ========================================================================= */

import { WebGLUtility, ShaderProgram } from '../lib/webgl.js';
// GLSL スクールでは cocopon 氏が製作・公開している GUI ツールを使っています
// https://tweakpane.github.io/docs/
import { Pane } from '../lib/tweakpane-4.0.0.min.js';

window.addEventListener('DOMContentLoaded', async () => {
  // WebGLApp クラスの初期化とリサイズ処理の設定
  const app = new WebGLApp();
  window.addEventListener('resize', app.resize, false);
  // アプリケーションのロードと初期化
  app.init('webgl-canvas');
  await app.load();
  // セットアップして描画を開始
  app.setup();
  app.render();
}, false);

class WebGLApp {
  /**
   * @constructor
   */
  constructor() {
    // 汎用的なプロパティ
    this.canvas = null;
    this.gl = null;
    this.running = false;

    // this を固定するためメソッドをバインドする
    this.resize = this.resize.bind(this);
    this.render = this.render.bind(this);

    // ===========================================
    // uniform 変数の定義
    // uniform = すべての頂点で「同じ値」が使われる
    // ===========================================
    this.uPointSize = 1.0;   // 点のサイズ倍率
    this.uRedBoost = 0.0;    // 赤の追加量（実験用）
    this.uGreenBoost = 0.0;  // 緑の追加量（実験用）
    this.uBlueBoost = 0.0;   // 青の追加量（実験用）

    // tweakpane を初期化（GUIスライダー）
    const pane = new Pane();

    // 点サイズのスライダー（uniform: 全点が同時に変わる）
    pane.addBlade({
      view: 'slider',
      label: 'point-size',
      min: 0.0,
      max: 2.0,
      value: this.uPointSize,
    })
    .on('change', (v) => {
      this.uPointSize = v.value;
    });

    // 赤の追加量（uniform: 全点の赤が同時に増える）
    pane.addBlade({
      view: 'slider',
      label: 'red-boost',
      min: -1.0,
      max: 1.0,
      value: this.uRedBoost,
    })
    .on('change', (v) => {
      this.uRedBoost = v.value;
    });

    // 緑の追加量
    pane.addBlade({
      view: 'slider',
      label: 'green-boost',
      min: -1.0,
      max: 1.0,
      value: this.uGreenBoost,
    })
    .on('change', (v) => {
      this.uGreenBoost = v.value;
    });

    // 青の追加量
    pane.addBlade({
      view: 'slider',
      label: 'blue-boost',
      min: -1.0,
      max: 1.0,
      value: this.uBlueBoost,
    })
    .on('change', (v) => {
      this.uBlueBoost = v.value;
    });
  }
  /**
   * シェーダやテクスチャ用の画像など非同期で読み込みする処理を行う。
   * @return {Promise}
   */
  async load() {
    const vs = await WebGLUtility.loadFile('./main.vert');
    const fs = await WebGLUtility.loadFile('./main.frag');
    this.shaderProgram = new ShaderProgram(this.gl, {
      vertexShaderSource: vs,
      fragmentShaderSource: fs,
      attribute: [
        'position',
        'color',
        'size',
      ],
      stride: [
        3,
        4,
        1,
      ],
      // ===========================================
      // uniform 変数（汎用変数）の定義
      // すべての頂点で「同じ値」を使う変数
      // ===========================================
      uniform: [
        'pointScale', // 点サイズの倍率
        'redBoost',   // 赤の追加量
        'greenBoost', // 緑の追加量
        'blueBoost',  // 青の追加量
      ],
      type: [
        'uniform1f',  // float型（数値1つ）
        'uniform1f',
        'uniform1f',
        'uniform1f',
      ],
    });
  }
  /**
   * WebGL のレンダリングを開始する前のセットアップを行う。
   */
  setup() {
    this.setupGeometry();
    this.resize();
    this.gl.clearColor(0.1, 0.1, 0.1, 1.0);
    this.running = true; // 繰り返し描画を行うためにフラグを真にする @@@
  }
  /**
   * ジオメトリ（頂点情報）を構築するセットアップを行う。
   * 30個の点を手書きでハードコード
   */
  setupGeometry() {
    // 頂点座標の定義（x, y, z を30個分）
    this.position = [
      // 1行目（上の方）
       0.0,  0.8,  0.0,   // 点1: 上中央
      -0.4,  0.7,  0.0,   // 点2: 左上
       0.4,  0.7,  0.0,   // 点3: 右上
      -0.7,  0.6,  0.0,   // 点4: 左端上
       0.7,  0.6,  0.0,   // 点5: 右端上

      // 2行目
      -0.8,  0.3,  0.0,   // 点6
      -0.4,  0.3,  0.0,   // 点7
       0.0,  0.3,  0.0,   // 点8
       0.4,  0.3,  0.0,   // 点9
       0.8,  0.3,  0.0,   // 点10

      // 3行目（中央）
      -0.6,  0.0,  0.0,   // 点11
      -0.2,  0.0,  0.0,   // 点12
       0.2,  0.0,  0.0,   // 点13
       0.6,  0.0,  0.0,   // 点14
       0.9,  0.0,  0.0,   // 点15

      // 4行目
      -0.8, -0.3,  0.0,   // 点16
      -0.4, -0.3,  0.0,   // 点17
       0.0, -0.3,  0.0,   // 点18
       0.4, -0.3,  0.0,   // 点19
       0.8, -0.3,  0.0,   // 点20

      // 5行目
      -0.6, -0.5,  0.0,   // 点21
      -0.2, -0.5,  0.0,   // 点22
       0.2, -0.5,  0.0,   // 点23
       0.6, -0.5,  0.0,   // 点24

      // 6行目（下の方）
      -0.7, -0.7,  0.0,   // 点25
      -0.3, -0.7,  0.0,   // 点26
       0.0, -0.8,  0.0,   // 点27: 下中央
       0.3, -0.7,  0.0,   // 点28
       0.7, -0.7,  0.0,   // 点29
       0.0, -0.5,  0.0,   // 点30: 真ん中下
    ];

    // 頂点カラーの定義（r, g, b, a を30個分）
    this.color = [
      // 1行目: 赤系
      1.0, 0.2, 0.2, 1.0,   // 点1: 赤
      0.9, 0.3, 0.1, 1.0,   // 点2: オレンジ赤
      1.0, 0.4, 0.3, 1.0,   // 点3: サーモン
      0.8, 0.1, 0.1, 1.0,   // 点4: ダークレッド
      1.0, 0.5, 0.4, 1.0,   // 点5: コーラル

      // 2行目: オレンジ〜黄色
      1.0, 0.6, 0.0, 1.0,   // 点6: オレンジ
      1.0, 0.7, 0.2, 1.0,   // 点7: ゴールド
      1.0, 0.9, 0.0, 1.0,   // 点8: 黄色
      0.9, 0.8, 0.1, 1.0,   // 点9: 山吹色
      1.0, 1.0, 0.3, 1.0,   // 点10: レモン

      // 3行目: 緑系
      0.2, 0.8, 0.2, 1.0,   // 点11: 緑
      0.4, 0.9, 0.4, 1.0,   // 点12: ライトグリーン
      0.0, 0.7, 0.3, 1.0,   // 点13: エメラルド
      0.3, 1.0, 0.5, 1.0,   // 点14: ミント
      0.1, 0.6, 0.1, 1.0,   // 点15: フォレスト

      // 4行目: 青〜シアン
      0.0, 0.7, 0.9, 1.0,   // 点16: シアン
      0.2, 0.6, 1.0, 1.0,   // 点17: スカイブルー
      0.1, 0.4, 0.9, 1.0,   // 点18: ブルー
      0.3, 0.5, 1.0, 1.0,   // 点19: コーンフラワー
      0.0, 0.3, 0.8, 1.0,   // 点20: ロイヤルブルー

      // 5行目: 紫〜ピンク
      0.6, 0.2, 0.8, 1.0,   // 点21: 紫
      0.8, 0.3, 0.9, 1.0,   // 点22: バイオレット
      1.0, 0.4, 0.8, 1.0,   // 点23: ピンク
      0.9, 0.2, 0.6, 1.0,   // 点24: マゼンタ

      // 6行目: いろいろ
      1.0, 1.0, 1.0, 1.0,   // 点25: 白
      0.7, 0.7, 0.7, 1.0,   // 点26: グレー
      0.2, 0.2, 0.2, 1.0,   // 点27: ダークグレー
      0.5, 0.3, 0.1, 1.0,   // 点28: ブラウン
      0.9, 0.7, 0.5, 1.0,   // 点29: ベージュ
      0.0, 1.0, 1.0, 1.0,   // 点30: アクア
    ];

    // 点描時のサイズの定義（30個分）
    this.pointSize = [
      // 1行目: 大きめ
      100.0,  // 点1
       80.0,  // 点2
       90.0,  // 点3
       70.0,  // 点4
       85.0,  // 点5

      // 2行目: 中くらい
       60.0,  // 点6
       50.0,  // 点7
       55.0,  // 点8
       65.0,  // 点9
       45.0,  // 点10

      // 3行目: 小さめ
       40.0,  // 点11
       35.0,  // 点12
       30.0,  // 点13
       38.0,  // 点14
       42.0,  // 点15

      // 4行目: バラバラ
       75.0,  // 点16
       25.0,  // 点17
       95.0,  // 点18
       20.0,  // 点19
       55.0,  // 点20

      // 5行目: 大きめ
       85.0,  // 点21
       70.0,  // 点22
       60.0,  // 点23
       90.0,  // 点24

      // 6行目: いろいろ
       15.0,  // 点25: 小
       50.0,  // 点26: 中
      120.0,  // 点27: 特大
       35.0,  // 点28
       45.0,  // 点29
       80.0,  // 点30
    ];

    // 頂点の生データを VBO に変換し配列に入れておく
    this.vbo = [
      WebGLUtility.createVbo(this.gl, this.position),
      WebGLUtility.createVbo(this.gl, this.color),
      WebGLUtility.createVbo(this.gl, this.pointSize),
    ];
  }
  /**
   * WebGL を利用して描画を行う。
   */
  render() {
    const gl = this.gl;

    // running が true の場合は requestAnimationFrame を呼び出す
    if (this.running === true) {
      requestAnimationFrame(this.render);
    }

    // ビューポートの設定と背景のクリア
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // プログラムオブジェクトを指定し、VBO と uniform 変数を設定
    this.shaderProgram.use();
    this.shaderProgram.setAttribute(this.vbo);
    this.shaderProgram.setUniform([
      // ===========================================
      // uniform 変数をシェーダーに送る
      // ここで指定した値が「全頂点で共通」で使われる
      // ===========================================
      this.uPointSize,   // 点サイズの倍率
      this.uRedBoost,    // 赤の追加量
      this.uGreenBoost,  // 緑の追加量
      this.uBlueBoost,   // 青の追加量
    ]);

    // 設定済みの情報を使って、頂点を画面にレンダリングする
    gl.drawArrays(gl.POINTS, 0, this.position.length / 3);
  }
  /**
   * リサイズ処理を行う。
   */
  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }
  /**
   * WebGL を実行するための初期化処理を行う。
   * @param {HTMLCanvasElement|string} canvas - canvas への参照か canvas の id 属性名のいずれか
   * @param {object} [option={}] - WebGL コンテキストの初期化オプション
   */
  init(canvas, option = {}) {
    if (canvas instanceof HTMLCanvasElement === true) {
      this.canvas = canvas;
    } else if (Object.prototype.toString.call(canvas) === '[object String]') {
      const c = document.querySelector(`#${canvas}`);
      if (c instanceof HTMLCanvasElement === true) {
        this.canvas = c;
      }
    }
    if (this.canvas == null) {
      throw new Error('invalid argument');
    }
    this.gl = this.canvas.getContext('webgl', option);
    if (this.gl == null) {
      throw new Error('webgl not supported');
    }
  }
}
