# VOICEVOX Engine CDK

https://github.com/VOICEVOX/voicevox_engine を AWS環境で動かすための CDK プロジェクト

GPU インスタンス（g4dn.xlarge / NVIDIA T4、Deep Learning Base AMI (Amazon Linux 2023)）を作成し、
UserData で `voicevox/voicevox_engine:nvidia-latest` コンテナを `--gpus all` でポート 50021 に起動します（`--restart always`）。
初回はイメージのダウンロードがあるため数分かかります。

## 使い方

```bash
npm install
npx cdk deploy
```

## 削除

```bash
npx cdk destroy
```

## 接続（SSM Session Manager）

セキュリティグループのインバウンドはすべて閉じています。接続は SSM Session Manager 経由で行い、キーペアは使いません。

前提: AWS CLI と Session Manager プラグイン（Mac: `brew install --cask session-manager-plugin`）

```bash
scripts/ssm.sh               # シェルに接続
scripts/ssm.sh port          # localhost:50021 → インスタンスの 50021
scripts/ssm.sh port 15021    # ローカル側のポートを変える場合
```

- セットアップのログ: `sudo cat /var/log/cloud-init-output.log`
- エンジンのログ: `sudo docker logs -f voicevox`
- GPU の確認: `nvidia-smi`

動作確認（`scripts/ssm.sh port` を別ターミナルで実行中に）:

```bash
curl -s -X POST 'http://localhost:50021/audio_query?speaker=1' --get --data-urlencode 'text=こんにちは' > query.json
curl -s -H 'Content-Type: application/json' -X POST -d @query.json 'http://localhost:50021/synthesis?speaker=1' > audio.wav
```

API ドキュメント: http://localhost:50021/docs

## 注意

- g4dn は GPU インスタンスのため料金が高めです。使わないときは `npx cdk destroy` してください。
- AMI を `MachineImage.lookup` で検索するため、デプロイ時は AWS 認証情報が必要です（結果は `cdk.context.json` にキャッシュされ、git 管理外）。
- 検証目的のため、EC2インスタンスはパブリックサブネットに配置しています。
