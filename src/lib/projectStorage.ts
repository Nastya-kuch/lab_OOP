import {
    writeTextFile,
    readTextFile,
    mkdir,
    exists,
} from '@tauri-apps/plugin-fs';
import { BaseDirectory } from '@tauri-apps/plugin-fs';

const BASE_DIR = BaseDirectory.Document;
const PROJECTS_PATH = 'VectorEngine/projects';
const INDEX_PATH = 'VectorEngine/index.json';

export interface ProjectMeta {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
}

export interface ProjectData {
    id: string;
    name: string;
    createdAt: string;
    updatedAt: string;
    lineAlg: string;
    shapes: object[];
}

async function ensureDir() {
    const dirExists = await exists(PROJECTS_PATH, { baseDir: BASE_DIR });
    if (!dirExists) {
        await mkdir(PROJECTS_PATH, { baseDir: BASE_DIR, recursive: true });
    }
}

export async function loadProjectIndex(): Promise<ProjectMeta[]> {
    try {
        const indexExists = await exists(INDEX_PATH, { baseDir: BASE_DIR });
        if (!indexExists) return [];
        const raw = await readTextFile(INDEX_PATH, { baseDir: BASE_DIR });
        return JSON.parse(raw);
    } catch {
        return [];
    }
}

async function saveProjectIndex(index: ProjectMeta[]) {
    await ensureDir();
    await writeTextFile(
        INDEX_PATH,
        JSON.stringify(index, null, 2),
        { baseDir: BASE_DIR }
    );
}

export async function saveProject(data: ProjectData): Promise<void> {
    await ensureDir();

    data.updatedAt = new Date().toISOString();

    const filePath = `${PROJECTS_PATH}/${data.id}.json`;
    await writeTextFile(
        filePath,
        JSON.stringify(data, null, 2),
        { baseDir: BASE_DIR }
    );

    const index = await loadProjectIndex();
    const existing = index.findIndex(p => p.id === data.id);

    const meta: ProjectMeta = {
        id: data.id,
        name: data.name,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
    };

    if (existing >= 0) {
        index[existing] = meta;
    } else {
        index.push(meta);
    }

    await saveProjectIndex(index);
}

export async function loadProject(id: string): Promise<ProjectData | null> {
    try {
        const filePath = `${PROJECTS_PATH}/${id}.json`;
        const fileExists = await exists(filePath, { baseDir: BASE_DIR });
        if (!fileExists) return null;

        const raw = await readTextFile(filePath, { baseDir: BASE_DIR });
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

export async function deleteProject(id: string): Promise<void> {
    try {
        const index = await loadProjectIndex();
        const newIndex = index.filter(p => p.id !== id);
        await saveProjectIndex(newIndex);
    } catch {
        // игнорируем ошибку
    }
}