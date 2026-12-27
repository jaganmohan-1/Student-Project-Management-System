let projectForm = document.getElementById("projectForm");

projectForm.addEventListener("submit", function(event) {

    event.preventDefault();

    let projectName =
        document.getElementById("projectName").value;

    let teamLeader =
        document.getElementById("teamLeader").value;

    let technology =
        document.getElementById("technology").value;

    let description =
        document.getElementById("description").value;

    const result = document.getElementById("projectResult");
    const heading = document.createElement("h2");
    heading.textContent = projectName;

    const details = [
        ["Team Leader:", teamLeader],
        ["Technology:", technology],
        ["Description:", description],
    ].map(([label, value]) => {
        const paragraph = document.createElement("p");
        const strong = document.createElement("strong");
        strong.textContent = `${label} `;
        paragraph.append(strong, document.createTextNode(value));
        return paragraph;
    });

    result.replaceChildren(heading, ...details);

});
