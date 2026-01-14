
/** ===========================================================================
 * このサンプルは、GLSL のその他のルールや仕様を解説するためのサンプルです。
 * 頂点シェーダ側に解説コメントが大量に記述されていますので、GLSL を記述するうえ
 * での最低限のルールを把握しておきましょう。
 * JavaScript のほうは変更箇所はなく、シェーダは少しだけ変更してあります。
 * ========================================================================= */

import { WebGLUtility, ShaderProgram } from '../lib/webgl.js';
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

    // uniform 変数用
    this.uPointSize = 1.0;
    this.uMouse = [0.0, 0.0]; // マウス座標用
    this.uTime = 0.0;         // 経過時間
    this.uShake = 0.0;        // 震えの強さ（0.0〜1.0）
    this.startTime = Date.now(); // 開始時刻

    // クリックで震えるイベント
    window.addEventListener('click', () => {
      this.uShake = 1.0; // 震え開始
    }, false);

    // tweakpane を初期化
    const pane = new Pane();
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

    // マウス座標用のイベントを設定
    window.addEventListener('pointermove', (mouseEvent) => {
      const x = mouseEvent.pageX / window.innerWidth;
      const y = mouseEvent.pageY / window.innerHeight;
      const signedX = x * 2.0 - 1.0;
      const signedY = y * 2.0 - 1.0;

      this.uMouse[0] = signedX;
      this.uMouse[1] = -signedY; // スクリーン空間とは正負が逆
    }, false);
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
      uniform: [
        'pointScale',
        'mouse', // マウスの座標を渡すための uniform 変数
        'time',  // 経過時間
        'shake', // 震えの強さ
      ],
      type: [
        'uniform1f',
        'uniform2fv', // GLSL 側で vec2 なので 2fv を使う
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
    this.gl.clearColor(0.2, 0.6, 0.9, 1.0); // 明るい青の背景
    this.running = true;
  }
  /**
   * ジオメトリ（頂点情報）を構築するセットアップを行う。
   * 精巧なスライムの顔を点で描く
   */
  setupGeometry() {
    this.position = [];
    this.color = [];
    this.pointSize = [];

    // 色の定義
    const BLUE = [0.3, 0.7, 1.0, 1.0];       // スライム本体（青）
    const WHITE = [1.0, 1.0, 1.0, 1.0];      // 白目
    const BLACK = [0.15, 0.15, 0.15, 1.0];   // 黒目
    const RED = [0.85, 0.25, 0.25, 1.0];     // 口

    // 格子の設定
    const COUNT = 40;  // 40×40 = 1600点
    const POINT_SIZE = 20.0;

    // 目の設定
    const LEFT_EYE = { x: -0.28, y: 0.15, radius: 0.18 };
    const RIGHT_EYE = { x: 0.28, y: 0.15, radius: 0.18 };
    const PUPIL_RADIUS = 0.07;

    // 口の設定（楕円弧）
    const MOUTH_CENTER = { x: 0.0, y: -0.25 };
    const MOUTH_WIDTH = 0.35;
    const MOUTH_HEIGHT = 0.15;

    for (let i = 0; i < COUNT; ++i) {
      const x = (i / (COUNT - 1)) * 2.0 - 1.0;
      for (let j = 0; j < COUNT; ++j) {
        const y = (j / (COUNT - 1)) * 2.0 - 1.0;

        // 各点の色を判定
        let color = BLUE;  // デフォルトは青

        // 左目の白目判定（円形）
        const distToLeftEye = Math.sqrt(
          Math.pow(x - LEFT_EYE.x, 2) + Math.pow(y - LEFT_EYE.y, 2)
        );
        // 右目の白目判定（円形）
        const distToRightEye = Math.sqrt(
          Math.pow(x - RIGHT_EYE.x, 2) + Math.pow(y - RIGHT_EYE.y, 2)
        );

        // 白目の範囲内か
        if (distToLeftEye < LEFT_EYE.radius) {
          color = WHITE;
          // 左目の黒目（中心に配置）
          if (distToLeftEye < PUPIL_RADIUS) {
            color = BLACK;
          }
        }
        if (distToRightEye < RIGHT_EYE.radius) {
          color = WHITE;
          // 右目の黒目（中心に配置）
          if (distToRightEye < PUPIL_RADIUS) {
            color = BLACK;
          }
        }

        // 口の判定（笑顔の弧）
        const mouthDx = (x - MOUTH_CENTER.x) / MOUTH_WIDTH;
        const mouthDy = (y - MOUTH_CENTER.y) / MOUTH_HEIGHT;
        // 下半分の楕円で、かつ縦方向が一定範囲内
        if (mouthDx * mouthDx + mouthDy * mouthDy < 1.0 &&
            y < MOUTH_CENTER.y + 0.02 &&
            y > MOUTH_CENTER.y - MOUTH_HEIGHT * 0.9) {
          color = RED;
        }

        this.position.push(x, y, 0.0);
        this.color.push(...color);
        this.pointSize.push(POINT_SIZE);
      }
    }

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

    // 時間の更新
    this.uTime = (Date.now() - this.startTime) / 1000.0;

    // 震えの減衰（毎フレーム少しずつ弱くなる）
    this.uShake *= 0.95;
    if (this.uShake < 0.001) this.uShake = 0.0;

    // ビューポートの設定と背景のクリア
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // プログラムオブジェクトを指定し、VBO と uniform 変数を設定
    this.shaderProgram.use();
    this.shaderProgram.setAttribute(this.vbo);
    this.shaderProgram.setUniform([
      this.uPointSize,
      this.uMouse, // マウス座標用
      this.uTime,  // 経過時間
      this.uShake, // 震えの強さ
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

