# Sign in with ChatGPT – eligibility and user consent

- SIWC is an OpenAI-supported OAuth flow. First registration uses `dynamic_agent_client`, stable `ext_agent_host_id`, `agent_name_hint`, fresh state/nonce/PKCE and a loopback callback at `127.0.0.1/auth/callback`.
- On the OpenAI sign-in page, a user may select `Continue with Google` when their ChatGPT account is associated with Google. The app does not sign into Google directly and does not read Word/PowerPoint sessions.
- Identity access (`openid profile email`) and ChatGPT plan usage (`offline_access resource.invoke chatgpt.tokens.use.direct`) are separate. The app only performs plan inference if the token response grants `chatgpt.tokens.use.direct`.
- OpenAI currently documents plan use for eligible open-source apps and personal local projects; paid/remote apps may need a separate access request. Plan and usage limits apply. Eligibility must be confirmed during a live Windows authorization attempt.
- Never share tokens or one user's plan with another person. Requests must be user-initiated from that local user's runtime. The application must remain free for the user to use the connected plan through SIWC.
- Keep tokens in local protected storage; do not ask for passwords, cookies or session tokens. Users can manage usage and revoke app access in ChatGPT settings.
- If SIWC is not available or plan scope is declined, use user-provided OpenAI API key or Gemini API with separate billing.
