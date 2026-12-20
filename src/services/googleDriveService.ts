export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  owners?: { displayName?: string; emailAddress?: string }[];
  trashed?: boolean;
}

export interface DriveActivitySummary {
  timestamp: string;
  actionLabel: string;
  actorLabel: string;
}

export class DriveAuthError extends Error {
  constructor(message = 'Sesi Google Drive kedaluwarsa atau belum terautentikasi.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

async function handleDriveResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    throw new DriveAuthError('Token akses Google Drive kedaluwarsa. Silakan masuk ulang.');
  }
  if (!res.ok) {
    let message = `Permintaan Google Drive gagal (${res.status})`;
    try {
      const errJson = await res.json();
      if (errJson?.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      // keep default message
    }
    throw new Error(message);
  }
  if (res.status === 204) {
    return {} as T;
  }
  return (await res.json()) as T;
}

export async function listDriveFiles(
  accessToken: string,
  options?: { searchQuery?: string; mimeFilter?: string }
): Promise<DriveFileItem[]> {
  const qParts: string[] = ['trashed = false'];
  if (options?.searchQuery?.trim()) {
    const escaped = options.searchQuery.trim().replace(/'/g, "\\'");
    qParts.push(`name contains '${escaped}'`);
  }
  if (options?.mimeFilter === 'folder') {
    qParts.push("mimeType = 'application/vnd.google-apps.folder'");
  } else if (options?.mimeFilter === 'docs') {
    qParts.push(
      "(mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' or mimeType = 'text/csv')"
    );
  } else if (options?.mimeFilter === 'media') {
    qParts.push(
      "(mimeType contains 'image/' or mimeType = 'application/pdf')"
    );
  }

  const params = new URLSearchParams({
    pageSize: '50',
    orderBy: 'modifiedTime desc',
    q: qParts.join(' and '),
    fields:
      'files(id,name,mimeType,size,modifiedTime,webViewLink,owners(displayName,emailAddress),trashed)',
  });

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const data = await handleDriveResponse<{ files?: DriveFileItem[] }>(res);
  return data.files ?? [];
}

export async function createDriveFolder(
  accessToken: string,
  folderName: string
): Promise<DriveFileItem> {
  const res = await fetch(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType,modifiedTime,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    }
  );
  return handleDriveResponse<DriveFileItem>(res);
}

export async function uploadFileToDrive(
  accessToken: string,
  fileBlob: Blob,
  fileName: string,
  mimeType: string
): Promise<DriveFileItem> {
  const metadata = {
    name: fileName,
    mimeType,
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', fileBlob, fileName);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: form,
    }
  );
  return handleDriveResponse<DriveFileItem>(res);
}

export async function renameDriveFile(
  accessToken: string,
  fileId: string,
  newName: string
): Promise<DriveFileItem> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size,modifiedTime,webViewLink`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: newName }),
    }
  );
  return handleDriveResponse<DriveFileItem>(res);
}

export async function trashDriveFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ trashed: true }),
    }
  );
  await handleDriveResponse(res);
}

export async function deleteDriveFilePermanent(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  await handleDriveResponse(res);
}

export async function queryDriveFileActivity(
  accessToken: string,
  fileId: string
): Promise<DriveActivitySummary[]> {
  const res = await fetch(
    'https://driveactivity.googleapis.com/v2/activity:query',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        itemName: `items/${fileId}`,
        pageSize: 10,
      }),
    }
  );
  const data = await handleDriveResponse<{
    activities?: Array<{
      timestamp?: string;
      primaryActionDetail?: Record<string, unknown>;
      actors?: Array<{ user?: { knownUser?: { personName?: string } } }>;
    }>;
  }>(res);

  return (data.activities ?? []).map((act) => {
    const actionKey = Object.keys(act.primaryActionDetail || {})[0] || 'aktivitas';
    const mapAction: Record<string, string> = {
      create: 'Dibuat',
      edit: 'Diubah',
      rename: 'Diganti nama',
      move: 'Dipindahkan',
      delete: 'Dihapus',
      restore: 'Dipulihkan',
      permissionChange: 'Perubahan izin',
    };
    const actor =
      act.actors?.[0]?.user?.knownUser?.personName || 'Pengguna Google Drive';
    return {
      timestamp: act.timestamp
        ? new Date(act.timestamp).toLocaleString('id-ID')
        : '-',
      actionLabel: mapAction[actionKey] || actionKey,
      actorLabel: actor,
    };
  });
}
