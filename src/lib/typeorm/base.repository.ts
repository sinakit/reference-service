import { readFile } from 'fs';
import { dirname, resolve } from 'path';
import { promisify } from 'util';

import { ObjectLiteral, Repository } from 'typeorm';

const readFileAsync = promisify(readFile);

/**
 * Custom Repository with enhanced raw SQL statement support
 */
export class BaseRepository<T extends ObjectLiteral> extends Repository<T> {
  /**
   * Run SQL with named parameters
   *
   * @param sql sql statement with TypeORM-style named params (e.g. :name)
   * @param params key-value object of parameter values
   */
  async $runSQL<R = any>(sql: string, params: ObjectLiteral): Promise<R> {
    const [q, p] = this.manager.connection.driver.escapeQueryWithParameters(sql, params, {});
    return this.query(q, p) as Promise<R>;
  }

  /**
   * Read a .sql file and run it with named parameters.
   * The file path is resolved relative to the calling file's directory.
   *
   * @param sqlPath path to the sql file (relative to the calling module)
   * @param params key-value object of parameter values
   */
  async $runSQLFile<R = any>(sqlPath: string, params: ObjectLiteral): Promise<R> {
    const callerDir = this.$getCallerDir();
    const fullPath = resolve(callerDir, sqlPath);
    const sql = await readFileAsync(fullPath, 'utf8');
    return this.$runSQL<R>(sql, params);
  }

  /**
   * Retrieve the directory of the immediate caller via stack trace
   */
  private $getCallerDir(): string {
    const err = new Error();
    const lines = (err.stack || '').split('\n');
    // lines[0] = 'Error', lines[1] = $getCallerDir, lines[2] = $runSQLFile, lines[3] = actual caller
    const callerLine = lines[3] || '';
    const match = callerLine.match(/\((.*):\d+:\d+\)/) || callerLine.match(/at (.*):\d+:\d+/);
    if (match) {
      return dirname(match[1]);
    }
    return process.cwd();
  }
}
