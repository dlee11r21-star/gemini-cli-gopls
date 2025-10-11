# Gemini CLI 的 Gopls 扩展

此扩展将 Go 语言服务器 (`gopls`) 的[**官方**MCP](https://tip.golang.org/gopls/features/mcp)与 Gemini CLI 集成。它通过在 CLI 环境中直接提供语言感知功能，使 Gemini 能够更精准地理解、编写和修改 Go 代码。

## 演示

为了展示效果，我在一个 Go 项目中分别使用和不使用此扩展执行了相同的代码重构任务。

使用此扩展时，Gemini CLI 会调用 `gopls` 工具获取精确的符号关系，并在每次文件修改后立即运行诊断，从而避免了在最终编译时才集中处理大量语法错误。

结果当然是好的:D(不然我做这插件干嘛)，使用此扩展进行重构的速度和准确性均有显著提升。例如，在该对比案例中，不使用扩展的情况下，Gemini 会遗漏对已重构代码的部分引用更新。

![compare](https://github.com/user-attachments/assets/c3913176-afae-4b9e-af23-a29dbd3dda81)

## 安装

使用以下 Gemini CLI 命令安装此扩展：

```bash
gemini extensions install https://github.com/Menghuan1918/gemini-cli-gopls
```

扩展在运行时会自动检查系统 `PATH` 中的 `gopls` 版本。由于 MCP 功能需要 `gopls` v0.20.0 或更高版本，如果未找到符合要求的 `gopls`，扩展将尝试自动下载并安装到 `~/go/bin` 目录。

如依然启动失败，请尝试手动将v0.20.0或更高版本的`gopls`安装到`PATH`中。

## 功能

此扩展为 Gemini CLI 提供了以下基于 `gopls` MCP 的工具：

- `go_diagnostics`：基于工作区的语法错误检查
- `go_file_context`：汇总文件的跨文件依赖关系
- `go_package_api`：提供外部/内部 Go 包 API 的信息
- `go_search`：在工作区中搜索符号
- `go_symbol_references`：提供 Go 符号的引用位置
- `go_workspace`：提供 Go 工作区信息

此外，插件也内置了gopls官方MCP的提示词，并对其进行了微小的修改，使其更为适应Gemini CLI，您可以在[GEMINI.md](./GEMINI.md)中查看。

> gopls官方MCP内置的提示词是使用`gopls mcp -instructions > GEMINI.md`导出的

## 用法

在 Go 项目(工作区含有`go.mod`)中启动时会自动加载相关的工具，否则仅会加载一个空MCP服务(避免报错)。
