
export const validate = (schema) => {
  return (req, res, next) => {
    const requestData = {
      body: req.body,
      params: req.params,
      query: req.query,
    };

    // First try request-object schemas.
    const requestResult = schema.safeParse(requestData);

    if (requestResult.success) {
      // Store all validated data separately.
      req.validated = requestResult.data;

      if (requestResult.data.body !== undefined) {
        req.body = requestResult.data.body;
      }

      if (requestResult.data.params !== undefined) {
        req.params = requestResult.data.params;
      }

      // Do not assign to req.query in Express 5.
      return next();
    }

    // Fall back to body-only schemas.
    const bodyResult = schema.safeParse(req.body);

    if (bodyResult.success) {
      req.body = bodyResult.data;
      req.validated = {
        body: bodyResult.data,
      };

      return next();
    }

    // Prefer the result with fewer validation issues.
    const errorResult =
      requestResult.error.issues.length < bodyResult.error.issues.length
        ? requestResult
        : bodyResult;

    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errorResult.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  };
};
