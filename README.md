# 未来対話コンパス

クライアントと5年後の事業の姿を話し合い、事業承継・第三者承継・事業譲渡・廃業清算などの検討テーマと次の一歩を整理するローカルWebツールです。

公開版: https://takatrp.github.io/future-dialogue-compass/

- 入力内容はブラウザ内に自動保存されます。
- 外部API・サーバー送信はありません。
- 結論を自動判定するツールではなく、対話時点の仮説と未確認事項を見える化します。

## 確認

```powershell
npm.cmd run test
npm.cmd run build
```

ビルド後の `dist/index.html` は、そのままダブルクリックしてブラウザで利用できます。開発元の `index.html` はES Modulesを使うため、ローカルサーバー経由で確認してください。
