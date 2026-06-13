async function loadView(path) {
  const response = await fetch(path);
  return response.text();
}

export default loadView;
