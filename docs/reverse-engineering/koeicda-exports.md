# Koeicda.dll 导出语义

`Koeicda.dll` 导出 20 个 CDAudio 接口。导出表中除通用别名外，控制函数的 RVA 为：

| 导出 | RVA | 当前语义证据 |
|---|---:|---|
| `CDAudioPlayTrack` | `0x1110` | 播放指定 CD 音轨/兼容音乐入口 |
| `CDAudioResume` | `0x1140` | 恢复播放 |
| `CDAudioStop` | `0x1160` | 停止播放 |
| `CDAudioPause` | `0x1180` | 暂停播放 |
| 其他 CDAudio 查询/初始化接口 | `0x1180`（转发/共用入口） | 驱动兼容层与状态查询 |

静态调用边和运行时消息捕获显示，游戏实际音乐控制通过该 DLL 向 `MP3Serv` 窗口发送：

* `0x1979`：Play
* `0x1980`：Stop
* `0x1982`：Pause
* `0x1983`：Resume

音乐文件映射和消息验证见 `analysis/native-music-mapping-validation.json`、`analysis/mp3serv-message-disassembly.txt`。因此 Koeicda 的音频控制接口已从“导出清单”提升为“导出 + 消息协议”级语义；CD 查询类接口仍未逐个动态验证返回值。
