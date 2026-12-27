const profileDetails = document.getElementById("profileDetails");

async function loadProfile() {
    const userName = localStorage.getItem("loggedInUser");
    const userEmail = localStorage.getItem("loggedInEmail");

    if (!userName || !userEmail) {
        alert("Please login first!");
        window.location.href = "login.html";
        return;
    }

    profileDetails.innerHTML = `
        <p><strong>Name:</strong> ${userName}</p>
        <p><strong>Email:</strong> ${userEmail}</p>
    `;
}

loadProfile();