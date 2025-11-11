const sendTokenResponse = (user, statusCode, res) => {
  // Create token
  const token = user.getSignedJwtToken();

  // Remove password from output
  const userData = user.getPublicProfile();

  // Return token in response body only (no cookies)
  res.status(statusCode)
    .json({
      success: true,
      token,
      data: userData
    });
};

module.exports = {
  sendTokenResponse
};
