package GameLogic.Managers;

import GameLogic.PureLogic.DBQueryRunner;

import javax.servlet.ServletException;
import java.sql.*;

public class DbConnector
{
	private DbConnector()
	{
	}

	private static Connection makeConnection() throws Exception {
		try {
			Class.forName("com.mysql.cj.jdbc.Driver");
			String url = System.getenv("CHESS_DB_URL");
			String user = System.getenv("CHESS_DB_USER");
			String password = System.getenv("CHESS_DB_PASSWORD");
			if (url == null || user == null || password == null) {
				throw new ServletException("Set CHESS_DB_URL, CHESS_DB_USER, and CHESS_DB_PASSWORD before starting the application.");
			}
			return DriverManager.getConnection(url, user, password);
		}
		catch (SQLException e)
		{
			e.printStackTrace();
			throw new ServletException("Servlet Could not display records.", e);
		}
		catch (ClassNotFoundException e)
		{
			throw new ServletException("JDBC Driver not found.", e);
		}
	}

	public static Object get(String query, DBQueryRunner runner, Object... parameters) throws Exception
	{
		try (Connection connection = makeConnection();
			 PreparedStatement statement = connection.prepareStatement(query)) {
			bind(statement, parameters);
			try (ResultSet results = statement.executeQuery()) {
				return runner.execute(results);
			}
		}
	}

	public static int update(String query, Object... parameters) throws Exception
	{
		try (Connection connection = makeConnection();
			 PreparedStatement statement = connection.prepareStatement(query)) {
			bind(statement, parameters);
			return statement.executeUpdate();
		}
	}

	public static int insertAndGetId(String query, Object... parameters) throws Exception {
		try (Connection connection = makeConnection();
			 PreparedStatement statement = connection.prepareStatement(query, Statement.RETURN_GENERATED_KEYS)) {
			bind(statement, parameters);
			statement.executeUpdate();
			try (ResultSet keys = statement.getGeneratedKeys()) {
				if (keys.next()) return keys.getInt(1);
				throw new SQLException("Insert did not return a generated key");
			}
		}
	}

	private static void bind(PreparedStatement statement, Object... parameters) throws SQLException {
		if (parameters == null) return;
		for (int i = 0; i < parameters.length; i++) statement.setObject(i + 1, parameters[i]);
	}

}
