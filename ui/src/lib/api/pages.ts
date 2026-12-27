export async function allPages<T>(
  load: (
    page: number,
  ) => Promise<{ data: T[]; metadata: { lastPage: number } }>,
) {
  const first = await load(1),
    result = [...first.data];
  for (let page = 2; page <= first.metadata.lastPage; page++)
    result.push(...(await load(page)).data);
  return result;
}
