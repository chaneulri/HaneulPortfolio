const viewer = document.querySelector('.food-page dialog');
document.querySelectorAll('.gallery button').forEach(button => {
  button.onclick = () => {
    const source = button.querySelector('img');
    const image = viewer.querySelector('img');
    image.src = source.src;
    image.alt = source.alt;
    viewer.showModal();
  };
});
viewer.onclick = () => viewer.close();
