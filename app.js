function renderLinks(groups) {
  const linksContainer = document.getElementById('links');

  groups.forEach(group => {
    // Create section element
    const section = document.createElement('section');
    section.className = 'group';

    // Create h2 element for group name
    const heading = document.createElement('h2');
    heading.textContent = group.group;

    // Create ul element
    const list = document.createElement('ul');

    // Add each item to the list
    group.items.forEach(item => {
      const listItem = document.createElement('li');
      const link = document.createElement('a');
      link.href = item.url;
      link.textContent = item.name;
      listItem.appendChild(link);
      list.appendChild(listItem);
    });

    // Assemble the section
    section.appendChild(heading);
    section.appendChild(list);

    // Add section to links container
    linksContainer.appendChild(section);
  });
}

// Call the function with the global LINKS variable
renderLinks(LINKS);
