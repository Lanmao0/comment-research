# 离线语种识别

[docs/detect.js](docs/detect.js) 包含 [tinyld 1.3.4](https://github.com/komodojp/tinyld) 的普通版浏览器模型和检测代码。该模型只负责估计一条评论的主要语种。实际翻译由研究台选择的翻译引擎完成，支持的语言范围可能不同。检测器在浏览器内运行，无需联网。

模型来自 [npm 原始包](https://registry.npmjs.org/tinyld/-/tinyld-1.3.4.tgz)，SHA-512 的 Base64 校验值为 `u26CNoaInA4XpDU+8s/6Cq8xHc2T5M4fXB3ICfXPokUQoLzmPgSZU02TAkFwFMJCWTjk53gtkS8pETTreZwCqw==`。文件中标有 Begin tinyld 和 End tinyld 的区段取自 `dist/tinyld.normal.browser.js`，仅去掉末尾的 ESM 导出语句。外层脚本延迟初始化模型，并为常用短评、链接和低置信度结果增加了处理逻辑。执行 `node tests/detect.cjs` 可用合成评论复测。

短句、混合语种及共用词汇可能导致误判，例如马来语和印尼语都使用 “terima kasih”。脚本只采样开头 2,048 个 UTF-16 代码单元，原始评论保持不变。检测结果不能推断评论者国籍、所在地或母语。

## tinyld

MIT License

Copyright (c) 2021 Komodo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
