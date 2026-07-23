function validate(schema, source = "body") {
  return (request, response, next) => {
    const result = schema.safeParse(request[source]);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));

      return response.status(400).json({
        status: "error",
        message: "Validation failed",
        errors,
      });
    }

    if (source === "body") {
      request.body = result.data;
    } else {
      request.validated = {
        ...request.validated,
        [source]: result.data,
      };
    }

    next();
  };
}

export default validate;
