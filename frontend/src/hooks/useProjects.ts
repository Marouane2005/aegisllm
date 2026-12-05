import { useEffect, useState } from 'react';
import api from '../api/client';
import type { Project } from '../api/types';
import { useResource } from './useResource';

const SELECTED_KEY = 'aegis_project';

export function useProjects() {
  return useResource(async () => (await api.get<Project[]>('/admin/projects')).data, []);
}

/**
 * The project the overview and audit log are showing. Shared between those
 * pages through localStorage, so switching pages keeps the selection.
 */
export function useSelectedProject(projects: Project[] | undefined) {
  const [selected, setSelected] = useState<string>(() => localStorage.getItem(SELECTED_KEY) ?? '');

  useEffect(() => {
    if (!projects) return;
    if (projects.length === 0) {
      setSelected('');
    } else if (!projects.some((p) => p.id === selected)) {
      setSelected(projects[0].id);
    }
  }, [projects, selected]);

  const select = (id: string) => {
    localStorage.setItem(SELECTED_KEY, id);
    setSelected(id);
  };

  return [selected, select] as const;
}
