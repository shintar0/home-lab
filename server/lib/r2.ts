import type { S3Client } from "@aws-sdk/client-s3";

// @aws-sdk は起動時ロードで33MB以上のRSSを消費するため、初回使用時に遅延ロードする
// Promise自体をキャッシュすることで、並列呼び出し時でも初期化処理を1度だけ実行する
type S3Mod = typeof import("@aws-sdk/client-s3");
type PresignMod = typeof import("@aws-sdk/s3-request-presigner");

type Clients = {
	r2: S3Client;
	r2Presign: S3Client;
	s3: S3Mod;
	presign: PresignMod;
};

let _clientsPromise: Promise<Clients> | null = null;

function getClients(): Promise<Clients> {
	if (!_clientsPromise) {
		_clientsPromise = (async () => {
			const [s3Mod, presignMod] = await Promise.all([
				import("@aws-sdk/client-s3"),
				import("@aws-sdk/s3-request-presigner"),
			]);
			const r2 = new s3Mod.S3Client({
				region: "auto",
				endpoint: process.env.R2_ENDPOINT,
				credentials: {
					accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
					secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
				},
				// MinIOではpath-styleのURLが必要（例: http://minio:9000/bucket/key）
				forcePathStyle: true,
			});
			const r2Presign = new s3Mod.S3Client({
				region: "auto",
				endpoint: process.env.R2_PUBLIC_ENDPOINT ?? process.env.R2_ENDPOINT,
				credentials: {
					accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
					secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
				},
				forcePathStyle: true,
			});
			return { r2, r2Presign, s3: s3Mod, presign: presignMod };
		})();
	}
	return _clientsPromise;
}

/**
 * R2から単一のオブジェクトを削除する
 * @param key 削除するオブジェクトのキー
 * @param bucket バケット名（省略時は 空文字）
 */
export const deleteObject = async (
	key: string,
	bucket = "",
): Promise<unknown> => {
	const { r2, s3 } = await getClients();
	return r2.send(new s3.DeleteObjectCommand({ Bucket: bucket, Key: key }));
};

/**
 * R2から複数のオブジェクトを一括削除する（最大1000件）
 * @param keys 削除するオブジェクトキーの配列
 * @param bucket バケット名（省略時は 空文字）
 */
export const deleteObjects = async (
	keys: string[],
	bucket = "",
): Promise<unknown> => {
	const { r2, s3 } = await getClients();
	return r2.send(
		new s3.DeleteObjectsCommand({
			Bucket: bucket,
			Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true },
		}),
	);
};

/**
 * R2にオブジェクトをアップロードする（サーバー内部処理用）
 * @param key R2上のオブジェクトキー
 * @param body アップロードする内容
 * @param contentType Content-Type
 * @param bucket バケット名（省略時は 空文字）
 */
export const putObject = async (
	key: string,
	body: Buffer | string,
	contentType: string,
	bucket = "",
): Promise<unknown> => {
	const { r2, s3 } = await getClients();
	return r2.send(
		new s3.PutObjectCommand({
			Bucket: bucket,
			Key: key,
			Body: body,
			ContentType: contentType,
		}),
	);
};

/**
 * 指定したR2キーの署名付きGET URLを生成する（ブラウザ再生用）
 * @param key R2上のオブジェクトキー
 * @param expiresIn URLの有効期限（秒）、デフォルト1時間
 * @param bucket バケット名（省略時は 空文字）
 * @returns 署名付きURL（ブラウザからアクセス可能）
 */
export const getPresignedUrl = async (
	key: string,
	expiresIn = 3600,
	bucket = "",
): Promise<string> => {
	const { r2Presign, s3, presign } = await getClients();
	return presign.getSignedUrl(
		r2Presign,
		new s3.GetObjectCommand({ Bucket: bucket, Key: key }),
		{ expiresIn },
	);
};

/**
 * ブラウザから直接R2へアップロードするための署名付きPUT URLを生成する
 * r2Presign クライアントを使うことで、署名のhostが公開URL（ブラウザからアクセス可能）になる
 * @param key R2上のオブジェクトキー
 * @param contentType アップロードファイルのContent-Type
 * @param expiresIn URLの有効期限（秒）、デフォルト1時間
 * @param bucket バケット名（省略時は 空文字）
 * @returns 署名付きPUT URL（ブラウザからアクセス可能）
 */
export const getPutPresignedUrl = async (
	key: string,
	contentType: string,
	expiresIn = 3600,
	bucket = "",
): Promise<string> => {
	const { r2Presign, s3, presign } = await getClients();
	return presign.getSignedUrl(
		r2Presign,
		new s3.PutObjectCommand({
			Bucket: bucket,
			Key: key,
			ContentType: contentType,
		}),
		{ expiresIn },
	);
};

/**
 * R2から指定キーのオブジェクトをBufferとして取得する（サーバー内部処理用）
 * @param key R2上のオブジェクトキー
 * @param bucket バケット名（省略時は 空文字）
 * @returns オブジェクトのバイナリデータ
 */
export const getObjectAsBuffer = async (
	key: string,
	bucket = "",
): Promise<Buffer> => {
	const { r2, s3 } = await getClients();
	const response = await r2.send(
		new s3.GetObjectCommand({ Bucket: bucket, Key: key }),
	);
	if (!response.Body) {
		throw new Error(`R2 object not found: ${key}`);
	}
	const bytes = await response.Body.transformToByteArray();
	return Buffer.from(bytes);
};

/**
 * R2から指定キーのオブジェクトを文字列として取得する（サーバー内部処理用）
 * @param key R2上のオブジェクトキー
 * @param bucket バケット名（省略時は 空文字）
 * @returns オブジェクトの文字列データ
 */
export const getObjectAsString = async (
	key: string,
	bucket = "",
): Promise<string> => {
	const { r2, s3 } = await getClients();
	const response = await r2.send(
		new s3.GetObjectCommand({ Bucket: bucket, Key: key }),
	);
	if (!response.Body) {
		throw new Error(`R2 object not found: ${key}`);
	}
	return response.Body.transformToString();
};

/**
 * R2の指定プレフィックス配下のオブジェクトキー一覧を取得する
 * @param prefix プレフィックス（例: "money/"）
 * @param bucket バケット名（省略時は 空文字）
 * @returns オブジェクトキーの配列
 */
export const listObjects = async (
	prefix: string,
	bucket = "",
): Promise<string[]> => {
	const { r2, s3 } = await getClients();
	const keys: string[] = [];
	let continuationToken: string | undefined;
	do {
		const response = await r2.send(
			new s3.ListObjectsV2Command({
				Bucket: bucket,
				Prefix: prefix,
				ContinuationToken: continuationToken,
			}),
		);
		for (const obj of response.Contents ?? []) {
			if (obj.Key) keys.push(obj.Key);
		}
		continuationToken = response.NextContinuationToken;
	} while (continuationToken);
	return keys;
};

/**
 * サーバー内部からアクセス可能な署名付きGET URLを生成する（ffmpegなどサーバー側処理用）
 * 内部エンドポイント（R2_ENDPOINT）を使用するため、コンテナ内から直接アクセスできる
 * @param key R2上のオブジェクトキー
 * @param expiresIn URLの有効期限（秒）、デフォルト5分
 * @param bucket バケット名（省略時は 空文字）
 * @returns サーバー内部からアクセス可能な署名付きURL
 */
export const getInternalPresignedUrl = async (
	key: string,
	expiresIn = 300,
	bucket = "",
): Promise<string> => {
	const { r2, s3, presign } = await getClients();
	return presign.getSignedUrl(
		r2,
		new s3.GetObjectCommand({ Bucket: bucket, Key: key }),
		{ expiresIn },
	);
};
